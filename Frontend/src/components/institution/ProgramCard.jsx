import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdmissionSource from './AdmissionSource'
import VerificationBadge from './VerificationBadge'
import ProgrammeOfferings from './ProgrammeOfferings'
import CareerRoleLinks from '../career/CareerRoleLinks'

export default function ProgramCard({ course }) {
  const [showRequirements, setShowRequirements] = useState(false)

  const hasRequirements = Boolean(
    course.core_requirements ||
    course.elective_requirements ||
    course.additional_requirements ||
    course.entry_requirements
  )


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
    <div className="bg-white rounded-2xl border border-outline-variant/60 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      {/* Header bar */}
      <div className="p-5 sm:p-6 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-2.5">
          <div className="min-w-0 flex-1 basis-52">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#eef5e6] text-primary border border-primary/25">
                {formatLevel(course.level)}
              </span>
              {course.duration && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#f1f4ee] text-on-surface-variant">
                  <span className="material-symbols-outlined text-[13px]">schedule</span>
                  {course.duration}
                </span>
              )}
            </div>

            <h3 className="break-words text-xl font-bold text-[#14231a] leading-snug">
              {course.title}
            </h3>

            {(course.faculty || course.department) && (
              <p className="text-xs font-medium text-outline mt-1 flex flex-wrap items-center gap-1.5">
                {course.faculty && <span>{course.faculty}</span>}
                {course.faculty && course.department && <span className="text-outline-variant">•</span>}
                {course.department && <span>{course.department}</span>}
              </p>
            )}
          </div>

          {/* Cut-off Point Badge */}
          <div className="flex flex-col items-end">
            <div className="bg-gradient-to-br from-[#e0a526]/10 via-[#e0a526]/5 to-transparent border border-[#ecd9ad]/80 px-3 py-1.5 rounded-xl text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7a4f00] block">
                Reported cut-off
              </span>
              <span className="text-lg font-black text-[#5c3c00] leading-none">
                {course.cutoff_point ? `Aggregate ${course.cutoff_point}` : 'Confirm with admissions'}
              </span>
            </div>
            {course.cutoff_point_year && (
              <span className="text-[10px] text-outline mt-1 font-medium">
                {course.cutoff_point_year}
              </span>
            )}
            <VerificationBadge course={course} className="mt-1.5" />
          </div>
        </div>

        {/* Description */}
        {course.description && (
          <p className="text-sm text-on-surface-variant leading-relaxed mt-2.5 line-clamp-3 hover:line-clamp-none transition-all">
            {course.description}
          </p>
        )}

        {/* Tuition from an official fee schedule; the detail and source are in the course page. */}
        {course.tuition_fee && (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">payments</span>
            <span className="font-semibold text-[#14231a]">Tuition:</span>
            {course.tuition_fee.split(' (')[0]}
            {/^https:\/\//i.test(course.tuition_source_url || '') && (
              <a href={course.tuition_source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-2">fee schedule</a>
            )}
          </p>
        )}
        {!course.cutoff_point && course.cutoff_source_name && course.cutoff_source_kind !== 'unrecorded' && (
          <div className="mt-3 rounded-xl border border-outline-variant/60 bg-[#f6f8f3] p-3"><AdmissionSource course={course} hideTuition /></div>
        )}
        <ProgrammeOfferings course={course} />
        <CareerRoleLinks
          careers={course.careers ?? []}
        />
        {/* Scoring System Notice */}
        {course.cutoff_point && (
          <div className="mt-3.5 flex items-start gap-2 bg-[#f6f8f3] border border-outline-variant/60 rounded-xl p-2.5 text-xs text-on-surface-variant">
            <span className="material-symbols-outlined text-[#7a4f00] text-base shrink-0 mt-0.5">
              info
            </span>
            <div className="leading-relaxed">
              <span className="font-semibold text-[#14231a]">Scoring system: </span>
              {course.cutoff_point_system || 'Confirm the scoring system and applicant category with the institution.'}
              <div className="mt-2"><AdmissionSource course={course} hideTuition /></div>
            </div>
          </div>
        )}
      </div>

      {/* Accordion Action Buttons */}
      <div className="mt-auto border-t border-outline-variant/60 bg-[#f6f8f3]/50 p-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {hasRequirements && (
            <button
              type="button"
              onClick={() => setShowRequirements(!showRequirements)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                showRequirements
                  ? 'bg-[#14231a] text-white shadow-sm'
                  : 'bg-white border border-outline-variant/60 text-on-surface-variant hover:bg-[#f1f4ee]'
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

        </div>

        <Link
          to={`/courses/${course.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary py-1 px-2 rounded-lg hover:bg-[#eef5e6] transition-colors"
        >
          <span>View Course Details</span>
          <span className="material-symbols-outlined text-sm">arrow_forward</span>
        </Link>
      </div>

      {/* Expandable Section 1: Admission Requirements */}
      {showRequirements && hasRequirements && (
        <div className="p-5 sm:p-6 border-t border-outline-variant/60 bg-[#f6f8f3]/70 space-y-3.5 text-xs animate-in fade-in duration-200">
          <h4 className="text-xs font-bold uppercase tracking-wider text-outline flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm text-on-surface-variant">info</span>
            Entry & Admission Requirements
          </h4>
          <p className="text-on-surface-variant leading-relaxed">These details are guidance. A recorded cut-off source does not verify every subject requirement or assessment below. Confirm the full requirements with the institution.</p>

          {course.core_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
              <span className="font-bold text-[#14231a] block mb-1">
                Core Subjects Requirement:
              </span>
              <p className="text-on-surface-variant leading-relaxed">
                {course.core_requirements}
              </p>
            </div>
          )}

          {course.elective_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
              <span className="font-bold text-[#14231a] block mb-1">
                Elective Subjects Requirement:
              </span>
              <p className="text-on-surface-variant leading-relaxed">
                {course.elective_requirements}
              </p>
            </div>
          )}

          {course.additional_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
              <span className="font-bold text-[#14231a] block mb-1">
                Source Notes & Additional Conditions:
              </span>
              <p className="text-on-surface-variant leading-relaxed">
                {course.additional_requirements}
              </p>
            </div>
          )}

          {!course.core_requirements && !course.elective_requirements && course.entry_requirements && (
            <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
              <p className="text-on-surface-variant leading-relaxed whitespace-pre-line">
                {course.entry_requirements}
              </p>
            </div>
          )}
        </div>
      )}

    </div>
  )
}
