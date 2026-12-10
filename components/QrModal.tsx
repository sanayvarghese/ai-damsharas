"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { qrUrl } from "@/lib/util";
import { CrossIcon } from "./Icons";
import CodeTicket from "./CodeTicket";

export default function QrModal() {
  const open = useGame((s) => s.qrOpen);
  const room = useGame((s) => s.room);
  const close = useGame((s) => s.closeQr);

  const url =
    typeof window !== "undefined" && room
      ? `${window.location.origin}${window.location.pathname}?roomid=${room.code}`
      : "";

  return (
    <AnimatePresence>
      {open && room && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            className="modal-card"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Join this room"
          >
            <button className="modal-close" onClick={close} aria-label="Close">
              <CrossIcon width={18} height={18} />
            </button>
            <h2>Scan to park</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="qr"
              src={qrUrl(url, 360)}
              alt={`QR code to join room ${room.code}`}
            />
            <CodeTicket code={room.code} small />
            <p className="muted">{url}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
