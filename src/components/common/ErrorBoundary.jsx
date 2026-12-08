import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("App ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-5">
          <div className="max-w-md w-full rounded-2xl bg-surface border-[1.5px] border-border p-7 text-center sekai-shadow space-y-4">
            <div className="text-4xl">⚠️</div>
            <h1 className="text-lg font-black">Đã có sự cố nhỏ xảy ra</h1>
            <p className="text-xs text-muted leading-relaxed">
              Trang gặp lỗi không mong muốn. Bạn thử tải lại trang để tiếp tục
              nhé.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 transition"
            >
              🔄 Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}