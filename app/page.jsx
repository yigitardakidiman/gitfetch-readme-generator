import LandingPage from '@/components/LandingPage';
import { fetchRepoStars } from '@/lib/github-api';
import { GITFETCH_REPO } from '@/lib/repo';

// Seconds before the star count is loaded again.
export const revalidate = 300;

export default async function Page() {
  let repoStars = null;
  try {
    repoStars = await fetchRepoStars(GITFETCH_REPO, { revalidate, signal: AbortSignal.timeout(3000) });
  } catch (e) {
    console.warn('Could not load the repo star count:', e?.message || e);
  }
  return <LandingPage repoStars={repoStars} />;
}
