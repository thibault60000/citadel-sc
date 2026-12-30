import 'react'

// custom properties in style={{ '--tone': … }} without a cast
declare module 'react' {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined
  }
}
