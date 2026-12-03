import { useEffect, useRef } from "react";

const FUR = "#343434";

function Eye({ socketRef, pupilRef, upperLidRef, lowerLidRef, clipId, src, cx, cy }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <clipPath id={clipId}>
        <circle r="42" />
      </clipPath>
      <circle ref={socketRef} r="40" fill="transparent" />
      <g ref={pupilRef} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <image href={src} x="-26" y="-25" width="52" height="50" />
      </g>
      <g clipPath={`url(#${clipId})`}>
        <rect
          ref={upperLidRef}
          x="-44"
          y="-44"
          width="88"
          height="46"
          fill={FUR}
          style={{ transformBox: "fill-box", transformOrigin: "center top" }}
        />
        <rect
          ref={lowerLidRef}
          x="-44"
          y="-2"
          width="88"
          height="46"
          fill={FUR}
          style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}
        />
      </g>
    </g>
  );
}

function setLid(ref, amount) {
  if (ref.current) ref.current.style.transform = `scaleY(${amount})`;
}

export default function CatLayer() {
  const upperSocket = useRef(null);
  const lowerSocket = useRef(null);
  const upperPupil = useRef(null);
  const lowerPupil = useRef(null);
  const upperLid = useRef(null);
  const upperLidBottom = useRef(null);
  const lowerLid = useRef(null);
  const lowerLidBottom = useRef(null);
  const headRef = useRef(null);
  const tailRef = useRef(null);

  useEffect(() => {
    const pointer = { x: window.innerWidth * 0.62, y: window.innerHeight * 0.28 };
    const lean = { x: 0, y: 0 };
    const current = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];
    const eyes = [
      [upperSocket, upperPupil],
      [lowerSocket, lowerPupil],
    ];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let tilt = 0;
    let blinking = false;
    let blinkStart = 0;
    let blinkChain = false;
    let nextBlink = performance.now() + 1600 + Math.random() * 1400;

    const onMove = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      lean.x = event.clientX / window.innerWidth - 0.5;
      lean.y = event.clientY / window.innerHeight - 0.5;
    };

    const lidAmount = (time) => {
      if (reduced) return 0;
      if (!blinking && time >= nextBlink) {
        blinking = true;
        blinkStart = time;
      }
      if (!blinking) return 0;
      const elapsed = time - blinkStart;
      const close = 80;
      const hold = 46;
      const open = 130;
      const total = close + hold + open;
      if (elapsed >= total) {
        blinking = false;
        if (!blinkChain && Math.random() < 0.22) {
          blinkChain = true;
          nextBlink = time + 170;
        } else {
          blinkChain = false;
          nextBlink = time + 3000 + Math.random() * 2000;
        }
        return 0;
      }
      if (elapsed < close) return elapsed / close;
      if (elapsed < close + hold) return 1;
      return 1 - (elapsed - close - hold) / open;
    };

    const tick = (time) => {
      eyes.forEach(([socketRef, pupilRef], index) => {
        const socket = socketRef.current;
        const pupil = pupilRef.current;
        if (!socket || !pupil) return;
        const box = socket.getBoundingClientRect();
        const pupilBox = pupil.getBoundingClientRect();
        const dx = pointer.x - (box.left + box.width / 2);
        const dy = pointer.y - (box.top + box.height / 2);
        const pupilRadius = Math.max(pupilBox.width, pupilBox.height) / 2;
        const max = Math.max(0, box.width / 2 - pupilRadius - 1);
        const distance = Math.hypot(dx, dy) || 1;
        const scale = Math.min(max, distance) / distance;
        const nextX = dx * scale;
        const nextY = dy * scale;
        const ease = reduced ? 1 : 0.16;
        current[index].x += (nextX - current[index].x) * ease;
        current[index].y += (nextY - current[index].y) * ease;
        pupil.style.transform = `translate(${current[index].x}px, ${current[index].y}px)`;
      });

      const lids = lidAmount(time);
      setLid(upperLid, lids);
      setLid(upperLidBottom, lids);
      setLid(lowerLid, lids);
      setLid(lowerLidBottom, lids);

      if (headRef.current) {
        const tiltTarget = reduced ? 0 : Math.max(-0.8, Math.min(0.8, Math.sin(time / 3600) * 0.35 + lean.x * 0.4));
        tilt += (tiltTarget - tilt) * (reduced ? 1 : 0.04);
        headRef.current.style.transform = `rotate(${tilt}deg)`;
      }

      if (tailRef.current) {
        const sway = reduced ? 0 : Math.sin(time / 3200) * 2.4;
        const nudge = reduced ? 0 : lean.x * 0.5;
        const angle = Math.max(-3, Math.min(3, sway + nudge));
        tailRef.current.style.transform = `rotate(${angle}deg)`;
      }

      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  const base = import.meta.env.BASE_URL;
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        ref={headRef}
        className="absolute left-0 top-16 w-14 sm:top-20 sm:w-24 lg:w-[140px]"
        style={{ transformOrigin: "30% 20%" }}
      >
        <svg viewBox="0 0 388 378" className="block h-auto w-full overflow-visible">
          <image href={`${base}cat-head.png`} width="388" height="378" />
          <path d="M164 164c5-3 14 4 17 13c-7 5-18 6-25 1c2-6 4-12 8-14z" fill="#d7a396" />
          <Eye
            socketRef={upperSocket}
            pupilRef={upperPupil}
            upperLidRef={upperLid}
            lowerLidRef={upperLidBottom}
            clipId="cat-eye-upper"
            src={`${base}cat-pupil-upper.png`}
            cx="179"
            cy="54.5"
          />
          <Eye
            socketRef={lowerSocket}
            pupilRef={lowerPupil}
            upperLidRef={lowerLid}
            lowerLidRef={lowerLidBottom}
            clipId="cat-eye-lower"
            src={`${base}cat-pupil-lower.png`}
            cx="51"
            cy="172.5"
          />
        </svg>
      </div>
      <img
        ref={tailRef}
        src={`${base}cat-tail.png`}
        alt=""
        className="absolute bottom-16 right-0 hidden h-auto w-[42%] max-w-[560px] sm:block"
        style={{ aspectRatio: "890 / 189", transformOrigin: "100% 100%" }}
      />
    </div>
  );
}
