"use client";

import { ToastContainer } from "react-toastify";

export function ToastHub() {
  return (
    <ToastContainer
      position="top-right"
      autoClose={5000}
      newestOnTop
      stacked
      closeOnClick
      pauseOnFocusLoss
      pauseOnHover
      draggable
      theme="dark"
      toastClassName="cid-toast"
    />
  );
}
