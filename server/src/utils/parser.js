import fs from 'fs/promises'
import pdfParse from 'pdf-parse'
import mammoth from 'mammoth'

export async function extractText(filePath) {
  const buffer = await fs.readFile(filePath)
  if (filePath.endsWith('.pdf')) {
    const data = await pdfParse(buffer)
    return data.text
  }
  if (filePath.endsWith('.docx') || filePath.endsWith('.doc')) {
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }
  throw new Error('Unsupported file type')
}
