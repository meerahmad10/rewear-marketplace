import React from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function ToastNotification() {
  const { toast } = useCart();

  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 size={18} color="#4ade80" />,
    error: <AlertCircle size={18} color="#f87171" />,
    warning: <AlertCircle size={18} color="#fbbf24" />,
    info: <Info size={18} color="#60a5fa" />
  };

  return (
    <div className="toast-container">
      <div className="toast">
        {icons[toast.type] || icons.info}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
