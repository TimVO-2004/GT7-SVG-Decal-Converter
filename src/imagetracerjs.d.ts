declare module 'imagetracerjs' {
  interface Color {
    r: number
    g: number
    b: number
    a: number
  }

  interface TraceOptions {
    ltres?: number
    qtres?: number
    pathomit?: number
    numberofcolors?: number
    colorsampling?: number
    colorquantcycles?: number
    strokewidth?: number
    roundcoords?: number
    rightangleenhance?: boolean
    viewbox?: boolean
    pal?: Color[]
  }

  const ImageTracer: {
    imagedataToSVG(
      imageData: ImageData,
      options?: TraceOptions
    ): string
  }

  export default ImageTracer
}