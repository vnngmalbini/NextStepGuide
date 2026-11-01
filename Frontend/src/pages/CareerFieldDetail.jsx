import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import CareerFieldResults from '../components/career/CareerFieldResults'
import { DetailBanner, DetailContainer, DetailStatus } from '../components/career/DetailPage'
import { fieldPhoto } from '../data/careerImages'
import { apiGet } from '../services/apiClient'

/**
 * A stable, linkable page for one career field - what "Back" from a career
 * or course detail page always lands on, so a young person can keep
 * browsing other careers and courses in the same field instead of being
 * dropped back at the quiz intro (whose result only ever lived in that
 * page's local, ephemeral state).
 */
export default function CareerFieldDetail() {
  const { careerPathId } = useParams()
  const [careerPath, setCareerPath] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    apiGet(`/career-paths/${careerPathId}/`)
      .then(setCareerPath)
      .catch(() => setLoadError("We couldn't load this career field. It may have been removed."))
      .finally(() => setLoading(false))
  }, [careerPathId])

  return (
    <DetailContainer backTo="/career-quiz" backLabel="Career Quiz">
      {loading ? (
        <DetailStatus>Loading career field…</DetailStatus>
      ) : loadError || !careerPath ? (
        <DetailStatus>{loadError || 'Career field not found.'}</DetailStatus>
      ) : (
        <>
          <DetailBanner eyebrow="Career field" title={careerPath.title} icon="explore" photo={fieldPhoto(careerPath.title)}>
            {careerPath.description && <p>{careerPath.description}</p>}
          </DetailBanner>

          <CareerFieldResults careerPath={careerPath} />
        </>
      )}
    </DetailContainer>
  )
}
