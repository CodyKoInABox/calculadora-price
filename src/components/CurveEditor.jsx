import { useEffect, useRef, useState } from 'react'
import useChartLib from '../useChartLib'
import { applyChartDefaults, useColorScheme, withAlpha } from '../chartTheme'
import { clampCurveValue, curveWeightAt, CURVE_MIN, CURVE_MAX } from '../engine/math'

const CURVE_SAMPLE_COUNT = 100
const CURVE_POINT_LABELS = ['Início', '20%', '40%', '60%', '80%', 'Fim']

function curveSeries(controls) {
  return Array.from({ length: CURVE_SAMPLE_COUNT + 1 }, (_, index) => {
    const progress = index / CURVE_SAMPLE_COUNT
    return { x: progress, y: curveWeightAt(progress, controls) }
  })
}

function controlSeries(controls) {
  return controls.map((value, index) => ({
    x: index / (controls.length - 1),
    y: value
  }))
}

export default function CurveEditor({ controls, activePreset, onChange, onPreset }) {
  const ChartLib = useChartLib()
  const scheme = useColorScheme()
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const chartRef = useRef(null)
  const controlsRef = useRef(controls)
  const activePointRef = useRef(0)
  const draggingRef = useRef(false)
  const [activePoint, setActivePoint] = useState(0)
  const [dragging, setDragging] = useState(false)

  controlsRef.current = controls
  activePointRef.current = activePoint

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!ChartLib) return undefined
    const t = applyChartDefaults(ChartLib)

    const chart = new ChartLib(canvas, {
      type: 'line',
      data: {
        datasets: [
          {
            id: 'curve',
            label: 'Curva calculada',
            data: curveSeries(controlsRef.current),
            parsing: false,
            borderColor: t.primary,
            backgroundColor: withAlpha(t.primary, 0.12),
            borderWidth: 3,
            fill: true,
            tension: 0,
            pointRadius: 0
          },
          {
            id: 'controls',
            label: 'Ponto de controle',
            data: controlSeries(controlsRef.current),
            parsing: false,
            borderColor: t.primary,
            showLine: false,
            pointRadius: 6,
            pointHoverRadius: 8,
            pointHitRadius: 18,
            pointBackgroundColor: ctx => ctx.dataIndex === activePointRef.current ? t.strong : t.surface,
            pointBorderColor: t.primary,
            pointBorderWidth: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { intersect: false, mode: 'nearest' },
        layout: { padding: { top: 15, right: 14, bottom: 8, left: 4 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `Peso relativo: ${Number(ctx.parsed.y).toFixed(2)}×`
            }
          }
        },
        scales: {
          x: { type: 'linear', display: false, min: 0, max: 1 },
          y: {
            min: CURVE_MIN,
            max: CURVE_MAX,
            border: { display: false },
            grid: { color: withAlpha(t.primary, 0.08) },
            ticks: { stepSize: .5, callback: v => `${Number(v).toFixed(1)}×`, font: { size: 9 } }
          }
        }
      }
    })
    chartRef.current = chart

    const updateData = next => {
      chart.data.datasets[0].data = curveSeries(next)
      chart.data.datasets[1].data = controlSeries(next)
    }

    const setFromPointer = event => {
      const value = chart.scales.y.getValueForPixel(event.offsetY)
      const next = [...controlsRef.current]
      next[activePointRef.current] = clampCurveValue(value, 0.05)
      updateData(next)
      chart.update('none')
      onChange(next, null)
    }

    const onPointerDown = event => {
      const points = chart.getDatasetMeta(1).data
      if (!points.length) return
      let pointIndex = 0
      let nearestDistance = Number.POSITIVE_INFINITY
      points.forEach((point, index) => {
        const distance = Math.hypot(point.x - event.offsetX, point.y - event.offsetY)
        if (distance < nearestDistance) {
          pointIndex = index
          nearestDistance = distance
        }
      })
      event.preventDefault()
      setActivePoint(pointIndex)
      activePointRef.current = pointIndex
      draggingRef.current = true
      setDragging(true)
      canvas.setPointerCapture(event.pointerId)
      setFromPointer(event)
    }

    const onPointerMove = event => {
      if (!draggingRef.current) return
      event.preventDefault()
      setFromPointer(event)
    }

    const onPointerUp = event => {
      if (!draggingRef.current) return
      draggingRef.current = false
      setDragging(false)
      if (canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      chart.destroy()
      chartRef.current = null
    }
  }, [onChange, ChartLib, scheme])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.data.datasets[0].data = curveSeries(controls)
    chart.data.datasets[1].data = controlSeries(controls)
    chart.update('none')
  }, [controls, activePoint])

  const onSliderChange = (index, value) => {
    const next = [...controls]
    next[index] = clampCurveValue(value, 0.05)
    onChange(next, null)
  }

  const presets = [
    ['linear', 'Crescente'],
    ['hill', 'Sobe e desce'],
    ['fast-start', 'Rápido → suave'],
    ['fast-end', 'Suave → rápido']
  ]

  return (
    <div className="curve-builder">
      <div className="curve-builder-head">
        <div>
          <strong>Desenhe a evolução das parcelas</strong>
          <span>Arraste os pontos. A linha usa a mesma interpolação limitada do cálculo.</span>
        </div>
        <div className="curve-live">● RECÁLCULO AO VIVO</div>
      </div>
      <div className="curve-presets" aria-label="Formatos prontos de curva">
        {presets.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`curve-preset${activePreset === id ? ' active' : ''}`}
            onClick={() => onPreset(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={`curve-editor-wrap${dragging ? ' dragging' : ''}`} ref={wrapRef}>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
        />
      </div>
      <div className="curve-sliders" role="group" aria-label="Peso relativo de cada ponto da curva">
        {controls.map((value, index) => (
          <label key={CURVE_POINT_LABELS[index]} className="curve-slider">
            <span>{CURVE_POINT_LABELS[index]}</span>
            <input
              type="range"
              min={CURVE_MIN}
              max={CURVE_MAX}
              step={0.05}
              value={value}
              aria-valuetext={`${Number(value).toFixed(2)}×`}
              onChange={e => onSliderChange(index, Number(e.target.value))}
            />
            <output>{Number(value).toFixed(2)}×</output>
          </label>
        ))}
      </div>
    </div>
  )
}
