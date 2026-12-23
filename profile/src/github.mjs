// Fetches everything the cards need from the GitHub GraphQL API.
const API = 'https://api.github.com/graphql';

async function gql(token, query, variables = {}) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-readme' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const CAL = `contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }`;

export async function fetchStats(token, login) {
  const base = await gql(token, `query($login:String!){ user(login:$login){
      createdAt followers { totalCount }
      repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) { totalCount }
      contributionsCollection { contributionYears ${CAL} }
    } }`, { login });
  const u = base.user;
  const years = [...u.contributionsCollection.contributionYears].sort();

  // Totals for every year the account has been active.
  const perYear = {};
  for (const y of years) {
    const d = await gql(token, `query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
        contributionsCollection(from:$from,to:$to){ contributionCalendar { totalContributions } } } }`,
      { login, from: `${y}-01-01T00:00:00Z`, to: `${y}-12-31T23:59:59Z` });
    perYear[y] = d.user.contributionsCollection.contributionCalendar.totalContributions;
  }

  const days = u.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
  const weeks = u.contributionsCollection.contributionCalendar.weeks.map(w => w.contributionDays.map(d => d.contributionCount));

  // Merged pull requests into repositories the user does not own.
  const prs = [];
  let after = null;
  for (let page = 0; page < 10; page++) {
    const d = await gql(token, `query($q:String!,$after:String){ search(query:$q, type:ISSUE, first:100, after:$after){
        issueCount pageInfo { hasNextPage endCursor }
        nodes { ... on PullRequest { title url mergedAt additions deletions
          repository { nameWithOwner primaryLanguage { name color } } } } } }`,
      { q: `is:pr author:${login} is:merged -user:${login}`, after });
    prs.push(...d.search.nodes.filter(n => n.mergedAt));
    if (!d.search.pageInfo.hasNextPage) break;
    after = d.search.pageInfo.endCursor;
  }
  prs.sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));

  return {
    fetchedAt: new Date().toISOString(),
    createdAt: u.createdAt,
    followers: u.followers.totalCount,
    publicRepos: u.repositories.totalCount,
    lastYearTotal: u.contributionsCollection.contributionCalendar.totalContributions,
    perYear,
    days,
    weeks,
    prs: prs.map(p => ({
      title: p.title, url: p.url, mergedAt: p.mergedAt, additions: p.additions, deletions: p.deletions,
      repo: p.repository.nameWithOwner,
      lang: p.repository.primaryLanguage?.name ?? 'Other',
      color: p.repository.primaryLanguage?.color ?? '#8b949e',
    })),
  };
}
