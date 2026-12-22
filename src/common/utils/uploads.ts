import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { env } from '../../config/env.js'
import { BadRequestError, NotFoundError } from '../errors/http-errors.js'

/** Files travel as base64 inside JSON bodies . */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024 // 8 MB

const STUDY_EXTENSIONS = new Set(['.pdf', '.txt', '.md', '.csv', '.zip', '.doc', '.docx'])

const STUDY_MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.csv': 'text/csv',
  '.zip': 'application/zip',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

export interface DecodedUpload {
  buffer: Buffer
  fileName: string
  mimeType: string
}

export function sanitizeFileName(raw: unknown, fallback: string): string {
  const base = typeof raw === 'string' ? path.basename(raw.trim().slice(0, 140)) : ''
  return base.replace(/[^a-zA-Z0-9._-]/g, '_') || fallback
}

function decodeBase64(raw: string, emptyMessage: string): Buffer {
  const stripped = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw
  const buffer = Buffer.from(stripped.replace(/\s+/g, ''), 'base64')
  if (buffer.length === 0) throw new BadRequestError(emptyMessage)
  if (buffer.length > MAX_UPLOAD_BYTES) throw new BadRequestError('File exceeds the 8 MB upload limit.')
  return buffer
}

const isPdf = (b: Buffer) => b.length >= 5 && b.subarray(0, 5).toString('ascii') === '%PDF-'

/** Study material uploaded by faculty (PDF, TXT, MD, CSV, ZIP, DOC, DOCX). */
export function decodeStudyFile(data: string, rawName: unknown, fallbackName: string): DecodedUpload {
  const fileName = sanitizeFileName(rawName, fallbackName)
  const ext = path.extname(fileName).toLowerCase()
  if (!STUDY_EXTENSIONS.has(ext)) {
    throw new BadRequestError('Unsupported file type. Allowed formats: PDF, TXT, MD, CSV, ZIP, DOC, DOCX.')
  }
  const buffer = decodeBase64(data, 'Uploaded file could not be decoded.')
  if (ext === '.pdf' && !isPdf(buffer)) throw new BadRequestError('The uploaded .pdf file is not a valid PDF.')
  // MIME type comes from the extension, never from the client
  return { buffer, fileName, mimeType: STUDY_MIME_BY_EXT[ext]! }
}

/** Lab solutions: real PDFs only. */
export function decodeSubmissionPdf(data: string, rawName: unknown): DecodedUpload {
  const fileName = sanitizeFileName(rawName, 'solution.pdf')
  const buffer = decodeBase64(data, 'Uploaded file could not be decoded.')
  if (path.extname(fileName).toLowerCase() !== '.pdf' || !isPdf(buffer)) {
    throw new BadRequestError('Only valid PDF documents (.pdf) are accepted for lab submissions.')
  }
  return { buffer, fileName, mimeType: 'application/pdf' }
}

function resolveStoragePath(storageKey: string): string {
  const resolved = path.resolve(env.uploadsDir, storageKey)
  if (!resolved.startsWith(env.uploadsDir + path.sep)) throw new BadRequestError('Invalid storage path.')
  return resolved
}

/** Writes bytes to disk and returns the storage key + new file id (the DB row is created by the caller). */
export async function writeUpload(upload: DecodedUpload): Promise<{ fileId: string; storageKey: string }> {
  await fs.promises.mkdir(env.uploadsDir, { recursive: true })
  const ext = path.extname(upload.fileName).toLowerCase() || '.bin'
  const storageKey = `${crypto.randomUUID()}${ext}`
  await fs.promises.writeFile(resolveStoragePath(storageKey), upload.buffer)
  return { fileId: `file-${crypto.randomUUID().slice(0, 12)}`, storageKey }
}

/** Best-effort cleanup when the DB write after an upload fails. */
export async function removeUpload(storageKey: string): Promise<void> {
  await fs.promises.rm(resolveStoragePath(storageKey), { force: true }).catch(() => {})
}

export function uploadPathOrThrow(storageKey: string): string {
  const resolved = resolveStoragePath(storageKey)
  if (!fs.existsSync(resolved)) throw new NotFoundError('Stored file missing on disk.')
  return resolved
}
