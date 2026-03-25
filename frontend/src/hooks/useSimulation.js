import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * Custom hook to manage a drug discovery simulation.
 * Handles REST + WebSocket communication with the FastAPI backend.
 */
export function useSimulation() {
  const [simulationId, setSimulationId] = useState(null)
  const [status, setStatus] = useState('idle') // idle | running | completed | failed
  const [progress, setProgress] = useState(0)
  const [logs, setLogs] = useState([])
  const [results, setResults] = useState(null)
  const [graphData, setGraphData] = useState(null)
  const wsRef = useRef(null)

  const appendLog = useCallback((line) => {
    setLogs(prev => [...prev, line])
  }, [])

  const connectWebSocket = useCallback((simId) => {
    // Determine correct WS protocol
    const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const wsHost = window.location.host
    const wsUrl = `${wsProtocol}://${wsHost}/ws/simulation/${simId}`

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('[WS] Connected to simulation stream')
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        if (data.type === 'ping') return

        if (data.log) {
          appendLog(data.log)
        }

        if (data.progress !== undefined) {
          setProgress(data.progress)
        }

        if (data.type === 'completed') {
          setStatus('completed')
          setProgress(100)
          // Fetch final results
          fetchResults(simId)
          fetchGraph(simId)
          ws.close()
        }

        if (data.type === 'error') {
          setStatus('failed')
        }
      } catch (e) {
        console.warn('[WS] Failed to parse message:', e)
      }
    }

    ws.onerror = (err) => {
      console.warn('[WS] Error:', err)
      // Fall back to polling
      startPolling(simId)
    }

    ws.onclose = () => {
      console.log('[WS] Disconnected')
    }
  }, [appendLog])

  const fetchResults = useCallback(async (simId) => {
    try {
      const res = await fetch(`/api/v1/simulation/${simId}/results`)
      if (res.ok) {
        const data = await res.json()
        setResults(data)
      }
    } catch (e) {
      console.error('Failed to fetch results:', e)
    }
  }, [])

  const fetchGraph = useCallback(async (simId) => {
    try {
      const res = await fetch(`/api/v1/simulation/${simId}/graph`)
      if (res.ok) {
        const data = await res.json()
        setGraphData(data)
      }
    } catch (e) {
      console.error('Failed to fetch graph:', e)
    }
  }, [])

  // Polling fallback if WebSocket fails
  const pollRef = useRef(null)
  const startPolling = useCallback((simId) => {
    if (pollRef.current) return
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/simulation/${simId}/status`)
        if (!res.ok) return
        const data = await res.json()

        setProgress(data.progress || 0)

        // Append new logs
        if (data.logs) {
          setLogs(data.logs)
        }

        if (data.status === 'completed') {
          setStatus('completed')
          setProgress(100)
          clearInterval(pollRef.current)
          pollRef.current = null
          fetchResults(simId)
          fetchGraph(simId)
        }

        if (data.status === 'failed') {
          setStatus('failed')
          clearInterval(pollRef.current)
          pollRef.current = null
        }
      } catch (e) {
        console.warn('Poll error:', e)
      }
    }, 1500)
  }, [fetchResults, fetchGraph])

  const startDiscovery = useCallback(async (prompt, numCandidates = 20) => {
    setStatus('running')
    setProgress(0)
    setLogs([])
    setResults(null)
    setGraphData(null)
    setSimulationId(null)

    try {
      const res = await fetch('/api/v1/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, num_candidates: numCandidates }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Failed to start simulation')
      }

      const data = await res.json()
      const simId = data.simulation_id
      setSimulationId(simId)

      // Connect WebSocket for live updates
      connectWebSocket(simId)
      // Also start polling as a reliability fallback (deduped by simId check)
      setTimeout(() => {
        if (status !== 'completed') startPolling(simId)
      }, 5000)
    } catch (e) {
      setStatus('failed')
      appendLog(`[ERR] ${e.message}`)
    }
  }, [connectWebSocket, startPolling, appendLog, status])

  const reset = useCallback(() => {
    if (wsRef.current) wsRef.current.close()
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
    setSimulationId(null)
    setStatus('idle')
    setProgress(0)
    setLogs([])
    setResults(null)
    setGraphData(null)
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close()
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  return {
    simulationId,
    status,
    progress,
    logs,
    results,
    graphData,
    startDiscovery,
    fetchGraph,
    fetchResults,
    reset,
  }
}
