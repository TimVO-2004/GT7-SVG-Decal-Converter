import { VTrace } from '@buzz-dee/vtrace'

self.onmessage = (event: MessageEvent<ImageData>) => {
  try {
    const imageData = event.data

    // VTracer configureren
    const tracer = new VTrace(imageData, {
      colorMode: 'color',
      clustering: 'color-cluster',
      hierarchical: 'stacked',
      mode: 'spline',

      // Kleuren en details
      colorPrecision: 6,
      layerDifference: 24,
      filterSpeckle: 6,

      // Vectorprecisie
      cornerThreshold: 60,
      lengthThreshold: 4,
      spliceThreshold: 45,
      pathPrecision: 1,

      // Vectorpaden vereenvoudigen en optimaliseren
      simplify: 0.75,
      optimize: 2,
    })

    const svg = tracer.getSVG()

    self.postMessage({
      success: true,
      svg,
    })
  } catch (error) {
    self.postMessage({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Vectorisatie mislukt.',
    })
  }
}