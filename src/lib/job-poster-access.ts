import { OPEN_JOB_STATUSES, type JobStatus } from "@/lib/status";

export function canExposeJobPoster(isPublic: boolean, status: JobStatus): boolean {
  return isPublic && OPEN_JOB_STATUSES.includes(status);
}