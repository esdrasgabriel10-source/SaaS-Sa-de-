import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from './ui/Feedback'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

/** Top-level error boundary — users never see stack traces. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // avoid logging any patient content; error name/stack only, dev aid
    console.error('[ErrorBoundary]', error.name, info.componentStack?.slice(0, 300))
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-md px-4 py-16">
          <ErrorState
            title="Algo não saiu como esperado"
            description="Uma parte da tela não pôde ser exibida. Recarregar geralmente resolve."
            onRetry={() => {
              this.setState({ hasError: false })
              window.location.reload()
            }}
          />
        </div>
      )
    }
    return this.props.children
  }
}
