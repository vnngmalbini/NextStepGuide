import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function ProgramCard({ course }) {
  const [showRequirements, setShowRequirements] = useState(false)
  const [showCareers, setShowCareers] = useState(false)

  const hasRequirements = Boolean(
    course.core_requirements ||
    course.elective_requirements ||
    course.additional_requirements ||
    course.entry_requirements
  )

  const careerList = Array.isArray(course.career_opportunities) ? course.career_opportunities : []
  const hasCareers = careerList.length > 0 || (course.careers && course.careers.length > 0)

  const formatLevel = (lvl) => {
    switch (lvl) {
      case 'bachelors':
        return "Bachelor's Degree"
      case 'diploma':
        return 'Diploma'
      case 'hnd':
        return 'Higher National Diploma (HND)'
      case 'certificate':
        return 'Certificate'
      case 'masters':
        return "Master's Degree"
      default:
        return lvl || 'Undergraduate'
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      {/* Header bar */}
      <div className="p-5 sm:p-6 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-2.5">
          <div className="flex-1 min-w-[240px]">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                {formatLevel(course.level)}
              </span>
              {course.duration && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-600">
                  <span className="material-symbols-outlined text-[13px]">schedule</span>
                  {course.duration}
                </span>
              )}
            </div>

            <h3 className="text-xl font-bold text-stone-900 leading-snug">
              {course.title}
            </h3>

            {(course.faculty || course.department) && (
              <p className="text-xs font-medium text-stone-500 mt-1 flex flex-wrap items-center gap-1.5">
                {course.faculty && <span>{course.faculty}</span>}
                {course.faculty && course.department && <span className="text-stone-300">•</span>}
                {course.department && <span>{course.department}</span>}
              </p>
            )}
          </div>

          {/* Cut-off Point Badge */}
          <div className="flex flex-col items-end">
            <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 px-3 py-1.5 rounded-xl text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                Cut-off Point
              </span>
              <span className="text-lg font-black text-amber-900 leading-none">
                {course.cutoff_point ? `Aggregate ${course.cutoff_point}` : 'Not available'}
              </span>
            </div>
            {course.cutoff_point_year && (
              <span className="text-[10px] text-stone-400 mt-1 font-medium">
                {course.cutoff_point_year}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        {course.description && (
          <p className="text-sm text-stone-600 leading-relaxed mt-2.5 line-clamp-3 hover:line-clamp-none transition-all">
            {course.description}
          </p>
        )}

        {/* Scoring System Notice */}
        {course.cutoff_point && (
          <div className="mt-3.5 flex items-start gap-2 bg-stone-50 border border-stone-200/60 rounded-xl p-2.5 text-xs text-stone-600">
            <span className="material-symbols-outlined text-amber-600 text-base shrink-0 mt-0.5">
              info
            </span>
            <div className="leading-relaxed">
              <span className="font-semibold text-stone-800">Scoring system: </span>
              {course.cutoff_point_system || 'WASSCE Aggregate (3 Core + 3 Best Electives). Lower aggregates represent more competitive scores; maximum qualifying aggregate is typically 24.'}
            </div>
          </div>
        )}
      </div>

      {/* Accordion Action Buttons */}
      <div className="mt-auto border-t border-stone-100 bg-stone-50/50 p-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {hasRequirements && (
            <button
              type="button"
              onClick={() => setShowRequirements(!showRequirements)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                showRequirements
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                checklist
              </span>
              <span>Admission Requirements</span>
              <span className={`material-symbols-outlined text-sm transition-transform duration-200 ${showRequirements ? 'rotate-180' : ''}`}>
                expand_more
              </span>
            </button>
          )}

          {hasCareers && (
            <button
              type="button"
              onClick={() => setShowCareers(!showCareers)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                showCareers
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-emerald-50 border border-emerald-200/70 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <span className="material-symbols-outlined text-sm text-inherit">
                work
              </span>
              <span>What Careers Can You Pursue?</span>
              <span className={`material-symbols-outlined text-sm transition-transform duration-200 ${showCareers ? 'rotate-180' : ''}`}>
                expand_more
              </span>
            </button>
          )}
        </div>

        <Link
          to={`/courses/${course.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 py-1 px-2 rounded-lg hover:bg-emerald-50 transition-colors"
        >
          <span>View Course Details</span>
          <span className="material-symbols-outlined text-sm">arrow_forward</span>
        </Link>
      </div>

      {/* Expandable Section 1: Admission Requirements */}
      {showRequirements && hasRequirements && (
        <div className="p-5 sm:p-6 border-t border-stone-200 bg-stone-50/70 space-y-3.5 text-xs animate-in fade-in duration-200">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm text-stone-600">verified</span>
            Entry & Admission Requirements
          </h4>

          {course.core_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-stone-200/80">
              <span className="font-bold text-stone-900 block mb-1">
                Core Subjects Requirement:
              </span>
              <p className="text-stone-700 leading-relaxed">
                {course.core_requirements}
              </p>
            </div>
          )}

          {course.elective_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-stone-200/80">
              <span className="font-bold text-stone-900 block mb-1">
                Elective Subjects Requirement:
              </span>
              <p className="text-stone-700 leading-relaxed">
                {course.elective_requirements}
              </p>
            </div>
          )}

          {course.additional_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-stone-200/80">
              <span className="font-bold text-stone-900 block mb-1">
                Additional Assessments & Conditions:
              </span>
              <p className="text-stone-700 leading-relaxed">
                {course.additional_requirements}
              </p>
            </div>
          )}

          {!course.core_requirements && !course.elective_requirements && course.entry_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-stone-200/80">
              <p className="text-stone-700 leading-relaxed whitespace-pre-line">
                {course.entry_requirements}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Expandable Section 2: What Careers Can You Pursue? */}
      {showCareers && hasCareers && (
        <div className="p-5 sm:p-6 border-t border-emerald-100 bg-emerald-50/40 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-700 text-lg">
                  rocket_launch
                </span>
                Career Opportunities & Industries
              </h4>
              <p className="text-xs text-emerald-800/80 mt-0.5">
                Real-world jobs you can pursue after completing this program and the qualifications required.
              </p>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {careerList.map((job, idx) => (
              <div
                key={idx}
                className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h5 className="font-bold text-sm text-stone-900 leading-snug">
                      {job.job_title}
                    </h5>
                    <span className="material-symbols-outlined text-emerald-600 text-base shrink-0">
                      work_outline
                    </span>
                  </div>

                  {job.job_description && (
                    <p className="text-xs text-stone-600 leading-relaxed mb-3">
                      {job.job_description}
                    </p>
                  )}

                  {/* Target Industries */}
                  {job.target_industries && job.target_industries.length > 0 && (
                    <div className="mb-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                        Target Industries
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {job.target_industries.map((ind, i) => (
                          <span
                            key={i}
                            className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-stone-100 text-stone-700"
                          >
                            {ind}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Certifications & Prerequisites */}
                {job.certifications_prerequisites && (
                  <div className="mt-2.5 pt-2.5 border-t border-stone-100 bg-stone-50/70 -mx-4 -mb-4 p-3 rounded-b-xl">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1 mb-0.5">
                      <span className="material-symbols-outlined text-[13px]">badge</span>
                      Prerequisites & Certifications
                    </span>
                    <p className="text-[11px] text-stone-600 leading-relaxed">
                      {job.certifications_prerequisites}
                    </p>
                  </div>
                )}
              </div>
            ))}

            {/* Also show linked career roles if available */}
            {careerList.length === 0 && course.careers && course.careers.map((c) => (
              <div
                key={c.id}
                className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <h5 className="font-bold text-sm text-stone-900 mb-1">
                    {c.title}
                  </h5>
                  {c.summary && (
                    <p className="text-xs text-stone-600 leading-relaxed mb-2">
                      {c.summary}
                    </p>
                  )}
                </div>
                <Link
                  to={`/careers/${c.id}`}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 mt-2"
                >
                  <span>Explore Career Role</span>
                  <span className="material-symbols-outlined text-xs">arrow_forward</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
