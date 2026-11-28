import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { useParams } from 'react-router-dom'
import CareerFieldResults from '../components/career/CareerFieldResults'
import { DetailBanner, DetailContainer, DetailStatus } from '../components/career/DetailPage'
import { fieldPhoto } from '../data/careerImages'
import { useApiResource } from '../hooks/useApiResource'
import { DetailSkeleton } from '../components/ui/Skeleton'

/**
 * A stable, linkable page for one career field - what "Back" from a career
 * or course detail page always lands on, so a young person can keep
 * browsing other careers and courses in the same field instead of being
 * dropped back at the quiz intro (whose result only ever lived in that
 * page's local, ephemeral state).
 */
export default function CareerFieldDetail() {
  const { careerPathId } = useParams()
  const { data: careerPath, loading, error: loadError, reload } = useApiResource(`/career-paths/${careerPathId}/`)

  return (
    <DetailContainer backTo="/career-quiz" backLabel="Career Quiz">
      {loading && !careerPath ? (
        <DetailSkeleton photo />
      ) : !careerPath ? (
        loadError ? (
        <ErrorState className="my-10" title="We couldn't load this career field" message={loadError} onRetry={reload} />
      ) : (
        <DetailStatus>Career field not found.</DetailStatus>
      )
      ) : (
        <>
          {loadError && <ErrorNotice className="mb-4" message={loadError} onRetry={reload} />}
          <DetailBanner eyebrow="Career field" title={careerPath.title} icon="explore" photo={fieldPhoto(careerPath.title)}>
            {careerPath.description && <p>{careerPath.description}</p>}
          </DetailBanner>

          <CareerFieldResults careerPath={careerPath} />
        </>
      )}
    </DetailContainer>
  )
}
