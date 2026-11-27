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
        <DetailStatus>{loadError || 'Career field not found.'}<button onClick={reload} className="ml-3 underline">Retry</button></DetailStatus>
      ) : (
        <>
          {loadError && <p role="alert">{loadError} <button onClick={reload} className="underline">Retry</button></p>}
          <DetailBanner eyebrow="Career field" title={careerPath.title} icon="explore" photo={fieldPhoto(careerPath.title)}>
            {careerPath.description && <p>{careerPath.description}</p>}
          </DetailBanner>

          <CareerFieldResults careerPath={careerPath} />
        </>
      )}
    </DetailContainer>
  )
}
