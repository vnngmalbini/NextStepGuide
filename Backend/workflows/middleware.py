from .models import Activity
class SystemErrorMiddleware:
    def __init__(self, get_response): self.get_response = get_response
    def __call__(self, request):
        response = self.get_response(request)
        if response.status_code >= 500 and not getattr(request, '_workflow_error_recorded', False):
            self.record(request, f'Server response: HTTP {response.status_code}')
        return response
    def record(self, request, summary):
        # Never persist request bodies, query strings, exception text, or credentials.
        try:
            Activity.objects.create(category='system_error', summary=summary)
            request._workflow_error_recorded = True
        except Exception:
            pass
    def process_exception(self, request, exception):
        self.record(request, f'Unhandled server error: {type(exception).__name__}')
        return None
