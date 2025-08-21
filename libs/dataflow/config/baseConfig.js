// 脚本文件（包括.xml, .json, .bpmn等）大小限制: 1 MB
const UPLOAD_MAX_FILESIZE_SCRIPT = 5 * 1024 * 1024
// 文档文件（包括.doc, .docx, .pdf, .jpg, .png等）大小限制: 100 MB
const UPLOAD_MAX_FILESIZE_DOC = 100 * 1024 * 1024
// 应用文件（包括.apk, .exe, .jar, .zip, ipa等）大小限制: 2048 MB
const UPLOAD_MAX_FILESIZE_APP = 2048 * 1024 * 1024

export {
  UPLOAD_MAX_FILESIZE_APP,
  UPLOAD_MAX_FILESIZE_DOC,
  UPLOAD_MAX_FILESIZE_SCRIPT,
}
