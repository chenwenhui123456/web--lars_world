import { useEffect, useRef, useState } from 'react'

// Development-only capture of the actual WebGL render, without generating frames.
export function PhotobookRecording({ stage }) {
  const recorder = useRef(null)
  const [recording, setRecording] = useState(false)
  const [url, setUrl] = useState(null)
  useEffect(() => () => { recorder.current?.stop(); }, [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  function toggle() {
    if (recording) { recorder.current.stop(); setRecording(false); return }
    const canvas = stage.current?.querySelector('canvas')
    if (!canvas) return
    const stream = canvas.captureStream(30)
    const chunks = []
    const capture = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 8000000 })
    capture.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
    capture.onstop = () => { stream.getTracks().forEach(track => track.stop()); recorder.current = null; setUrl(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }))) }
    recorder.current = capture
    capture.start()
    setRecording(true)
  }
  return <div style={{ position:'fixed', bottom:8, right:8, zIndex:20, fontSize:12 }}>
    <button onClick={toggle}>{recording ? '停止验收录制' : '录制翻页验收'}</button>
    {url && <a href={url} download="concert-five-page-turns.webm">下载翻页录屏</a>}
  </div>
}
