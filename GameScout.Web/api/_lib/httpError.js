// Shared by the functions in /api. Vercel doesn't publish files in folders starting with "_".

/** An error whose message is safe to show the user, with the HTTP status to answer with. */
export class HttpError extends Error {
  /** @param {number} status @param {string} message Shown to the user. */
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
