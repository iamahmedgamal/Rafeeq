export async function withRequestDeadline(operation, milliseconds = 15000) {
  const controller = new AbortController()
  let timer
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      const error = new Error('Request deadline exceeded')
      error.name = 'AbortError'
      reject(error)
    }, milliseconds)
  })
  try { return await Promise.race([Promise.resolve().then(() => operation(controller.signal)), deadline]) }
  finally { clearTimeout(timer) }
}
