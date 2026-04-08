import * as Minio from 'minio'

// 对象存储配置（必须配置，无回退）
const endpoint = process.env.OSS_ENDPOINT?.replace('https://', '').replace('http://', '')
const port = process.env.OSS_PORT ? parseInt(process.env.OSS_PORT) : 443
const useSSL = process.env.OSS_USE_SSL !== 'false'
const accessKey = process.env.OSS_ACCESS_KEY
const secretKey = process.env.OSS_SECRET_KEY
const bucketName = process.env.OSS_BUCKET

// 校验配置
if (!endpoint || !accessKey || !secretKey || !bucketName) {
  throw new Error('对象存储配置不完整，请检查环境变量: OSS_ENDPOINT, OSS_ACCESS_KEY, OSS_SECRET_KEY, OSS_BUCKET')
}

console.log('Object Storage Config:')
console.log('  Endpoint:', endpoint)
console.log('  Port:', port)
console.log('  UseSSL:', useSSL)
console.log('  Bucket:', bucketName)

const minioClient = new Minio.Client({
  endPoint: endpoint,
  port: port,
  useSSL: useSSL,
  accessKey: accessKey,
  secretKey: secretKey,
  region: process.env.OSS_REGION || 'us-east-1'
})

// 确保 bucket 存在
async function ensureBucket() {
  const exists = await minioClient.bucketExists(bucketName)
  if (!exists) {
    await minioClient.makeBucket(bucketName, process.env.OSS_REGION || 'us-east-1')
  }
}

// 上传文件（仅对象存储，失败直接报错）
export async function uploadFile(objectName, buffer, mimeType = 'application/octet-stream') {
  await ensureBucket()

  await minioClient.putObject(bucketName, objectName, buffer, buffer.length, {
    'Content-Type': mimeType
  })

  // 生成预签名URL（24小时有效）
  const url = await minioClient.presignedGetObject(bucketName, objectName, 24 * 60 * 60)

  return { objectName, url }
}

// 获取文件流
export async function getFileStream(objectName) {
  return await minioClient.getObject(bucketName, objectName)
}

// 生成预签名 URL（用于直接访问文件）
export async function getPresignedUrl(objectName, expirySeconds = 24 * 60 * 60) {
  return await minioClient.presignedGetObject(bucketName, objectName, expirySeconds)
}

// 删除文件
export async function deleteFile(objectName) {
  await minioClient.removeObject(bucketName, objectName)
  return true
}

// 生成对象名称
export function generateObjectName(userId, originalName) {
  const timestamp = Date.now()
  const random = Math.round(Math.random() * 1e9)
  const ext = originalName.split('.').pop()
  return `resumes/${userId}/${timestamp}-${random}.${ext}`
}

export { bucketName as config }
