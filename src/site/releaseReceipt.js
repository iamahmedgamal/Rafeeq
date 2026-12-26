// Public website APKs only. A native/Play release is never a fallback for this channel.
const ROOT = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/'
const SIGNER = '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
export function isWebsiteReleaseReceipt(d) {
  return !!d && d.packageName === 'eg.rafeeq.app' &&
    typeof d.version === 'string' && /^\d+\.\d+\.\d+$/.test(d.version) &&
    Number.isSafeInteger(d.build) && d.build > 0 &&
    d.apkUrl === ROOT + 'v' + d.version + '/rafeeq.apk' &&
    typeof d.apkSha256 === 'string' && /^[0-9a-f]{64}$/.test(d.apkSha256) &&
    d.signer === SIGNER
}
