import { env } from '../config/env.js';

export interface PullRequestFile {
  additions: number;
  changes: number;
  deletions: number;
  filename: string;
  patch?: string;
  status: string;
}

export interface PullRequestContext {
  author: string;
  base: string;
  body: string;
  changedFiles: PullRequestFile[];
  head: string;
  number: number;
  state: string;
  title: string;
  url: string;
}

interface GitHubPullResponse {
  base: { ref: string };
  body?: string | null;
  head: { ref: string };
  html_url: string;
  number: number;
  state: string;
  title: string;
  user?: { login?: string };
}

const githubHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }

  return headers;
};

const readJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url, { headers: githubHeaders() });
  if (!response.ok) {
    throw new Error(`GitHub request failed: ${response.status} ${await response.text()}`);
  }

  return (await response.json()) as T;
};

export const getPullRequestContext = async (
  owner: string,
  repo: string,
  pullNumber: number,
): Promise<PullRequestContext> => {
  const baseUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`;
  const pull = await readJson<GitHubPullResponse>(baseUrl);
  const files = await readJson<PullRequestFile[]>(`${baseUrl}/files?per_page=100`);

  return {
    author: pull.user?.login ?? 'unknown',
    base: pull.base.ref,
    body: pull.body ?? '',
    changedFiles: files,
    head: pull.head.ref,
    number: pull.number,
    state: pull.state,
    title: pull.title,
    url: pull.html_url,
  };
};

