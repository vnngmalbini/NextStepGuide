import time
from functools import lru_cache

from django.conf import settings
from groq import APIError, APIStatusError, Groq


class GroqServiceError(Exception):
    """Raised when a Groq API call fails or returns no usable reply."""


# Groq's servers occasionally return a transient error under high demand;
# a couple of quick retries clears most of these without surfacing an error.
_MAX_ATTEMPTS = 3
_RETRY_DELAY_SECONDS = 2
_RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}

# Appended to every system prompt (Groq and Gemini) so all assistants on the
# site write the same plain way.
WRITING_STYLE_RULE = (
    'Writing style: never use em dashes or en dashes. Use a comma, a full stop, '
    'a colon or brackets instead, and use "to" for ranges (for example "March to April").'
)


def with_style_rule(system_prompt):
    return f'{system_prompt}\n\n{WRITING_STYLE_RULE}'


def call_groq(messages, system_prompt, max_output_tokens=1024):
    """Call Groq with the given conversation `messages` and return the reply text.

    `messages` is a list of {'role': 'user' | 'assistant', 'content': ...} dicts.
    """
    client = Groq(api_key=settings.GROQ_API_KEY)
    full_messages = [{'role': 'system', 'content': with_style_rule(system_prompt)}, *messages]

    last_error = None
    for attempt in range(1, _MAX_ATTEMPTS + 1):
        try:
            response = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=full_messages,
                max_tokens=max_output_tokens,
            )
        except APIStatusError as exc:
            last_error = exc
            if exc.status_code in _RETRYABLE_STATUS_CODES and attempt < _MAX_ATTEMPTS:
                time.sleep(_RETRY_DELAY_SECONDS)
                continue
            raise GroqServiceError(str(exc)) from exc
        except APIError as exc:
            raise GroqServiceError(str(exc)) from exc

        text = response.choices[0].message.content
        if not text:
            raise GroqServiceError('No text response received from the model.')

        return text

    raise GroqServiceError(str(last_error)) from last_error


# Server errors are worth a quick retry while streaming; a 429 (quota used
# up) is not, the caller can fall back to another provider straight away
# instead of making the user wait out the rate-limit window.
_STREAM_RETRYABLE_STATUS_CODES = {500, 502, 503, 504}


@lru_cache(maxsize=1)
def _streaming_client(api_key):
    # One shared client keeps its HTTPS connection to Groq alive between
    # requests (no fresh TLS handshake per reply). The SDK's own retries are
    # off because they'd silently sleep through a rate limit.
    return Groq(api_key=api_key, max_retries=0)


def stream_groq(messages, system_prompt, max_output_tokens=1024, reasoning_effort=None, model=None):
    """Like `call_groq`, but yields the reply text in chunks as it's generated.

    Server errors are retried only before the first chunk arrives, once
    text has been yielded the caller has already shown it, so a later
    failure raises GroqServiceError instead of silently starting over.
    """
    client = _streaming_client(settings.GROQ_API_KEY)
    full_messages = [{'role': 'system', 'content': with_style_rule(system_prompt)}, *messages]
    extra = {'reasoning_effort': reasoning_effort, 'include_reasoning': False} if reasoning_effort else {}

    for attempt in range(1, _MAX_ATTEMPTS + 1):
        yielded = False
        try:
            stream = client.chat.completions.create(
                model=model or settings.GROQ_MODEL,
                messages=full_messages,
                max_tokens=max_output_tokens,
                stream=True,
                **extra,
            )
            for chunk in stream:
                text = chunk.choices[0].delta.content if chunk.choices else None
                if text:
                    yielded = True
                    yield text
        except APIStatusError as exc:
            if not yielded and exc.status_code in _STREAM_RETRYABLE_STATUS_CODES and attempt < _MAX_ATTEMPTS:
                time.sleep(_RETRY_DELAY_SECONDS)
                continue
            raise GroqServiceError(str(exc)) from exc
        except APIError as exc:
            raise GroqServiceError(str(exc)) from exc

        if not yielded:
            raise GroqServiceError('No text response received from the model.')
        return
