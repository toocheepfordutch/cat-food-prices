import { useEffect, useRef } from "react";

const EYE = "#E8B954";
const FUR = { dark: "#1a1a1a", light: "#f3ebdf" };

// 388×378 畫面原點在 698 SVG 裡的位置。縮放約為 1，眼睛對齊現況。
const ORIGIN_X = 309.9578;
const ORIGIN_Y = 320.5099;
const FACE_W = 388;
const FACE_H = 378;
// B：rotate(-45) 之後，本地 +Y 是閉合方向，剩下的細縫是「/」。
const EYE_ROT = -45;

const EYE_UPPER = {
  cx: 488.962,
  cy: 375.0125,
  d: "M461.754 402.221C478.772 419.24 504.781 420.865 519.798 405.849C534.815 390.832 533.189 364.823 516.17 347.804C499.151 330.785 473.142 329.16 458.126 344.176C443.109 359.193 444.735 385.202 461.754 402.221Z",
};
const EYE_LOWER = {
  cx: 360.962,
  cy: 493.0125,
  d: "M333.754 520.221C350.772 537.24 376.781 538.865 391.798 523.849C406.815 508.832 405.189 482.823 388.17 465.804C371.151 448.785 345.142 447.16 330.126 462.176C315.109 477.193 316.735 503.202 333.754 520.221Z",
};

// 尾巴躲開。距離可見毛色 100px 內往右下讓，離開後慢慢回來。與擺尾寫在同一個 transform。
const PROXIMITY = 100;
const DODGE_X_RATIO = 0.09;
const DODGE_Y = 6;
const DODGE_ROT = -2;
const EASE_OUT = 0.22;
const EASE_RETURN = 0.085;
const TOUCH_HOLD_MS = 550;
// cat-tail.svg 實體筆畫（不含陰影）佔 viewBox 的比例，用來算接近距離。
const INK = { l: 27.018 / 1070, t: 37 / 336, r: 1002.856 / 1070, b: 284.266 / 336 };

function inkDistance(el, x, y) {
  const rect = el.getBoundingClientRect();
  const left = rect.left + rect.width * INK.l;
  const right = rect.left + rect.width * INK.r;
  const top = rect.top + rect.height * INK.t;
  const bottom = rect.top + rect.height * INK.b;
  const dx = Math.max(left - x, 0, x - right);
  const dy = Math.max(top - y, 0, y - bottom);
  return Math.hypot(dx, dy);
}

// SVG 只認一個 transform 屬性。閉合必須寫在同一條字串裡，不能拆成兩個屬性。
function slitTransform(cx, cy, amount) {
  const scale = amount >= 1 ? 0 : 1 - amount;
  return `translate(${cx} ${cy}) rotate(${EYE_ROT}) scale(1 ${scale}) rotate(${-EYE_ROT}) translate(${-cx} ${-cy})`;
}

function Eye({ socketRef, pupilRef, coverRef, slitRef, clipRef, clipId, src, cx, cy, d, fur }) {
  return (
    <g>
      <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
        <path ref={clipRef} d={d} />
      </clipPath>
      <circle ref={socketRef} cx={cx} cy={cy} r="40" fill="transparent" />
      <path ref={coverRef} d={d} fill={fur} stroke={fur} strokeWidth="2.5" visibility="hidden" />
      <path ref={slitRef} d={d} fill={EYE} visibility="hidden" />
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${cx} ${cy})`}>
          <g ref={pupilRef} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <image href={src} x="-26" y="-25" width="52" height="50" />
          </g>
        </g>
      </g>
    </g>
  );
}

function paintLid(eye, amount) {
  const open = amount <= 0;
  const shut = amount >= 1;
  const transform = slitTransform(eye.cx, eye.cy, amount);
  if (eye.cover.current) eye.cover.current.setAttribute("visibility", open ? "hidden" : "visible");
  if (eye.slit.current) {
    eye.slit.current.setAttribute("visibility", open || shut ? "hidden" : "visible");
    eye.slit.current.setAttribute("transform", transform);
  }
  if (eye.clip.current) {
    if (open) eye.clip.current.removeAttribute("transform");
    else eye.clip.current.setAttribute("transform", transform);
  }
  if (eye.pupil.current) eye.pupil.current.setAttribute("visibility", shut ? "hidden" : "visible");
}

export default function CatLayer({ theme = "dark" }) {
  const upperSocket = useRef(null);
  const lowerSocket = useRef(null);
  const upperPupil = useRef(null);
  const lowerPupil = useRef(null);
  const upperCover = useRef(null);
  const lowerCover = useRef(null);
  const upperSlit = useRef(null);
  const lowerSlit = useRef(null);
  const upperClip = useRef(null);
  const lowerClip = useRef(null);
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
      {
        socket: upperSocket,
        pupil: upperPupil,
        cover: upperCover,
        slit: upperSlit,
        clip: upperClip,
        cx: EYE_UPPER.cx,
        cy: EYE_UPPER.cy,
      },
      {
        socket: lowerSocket,
        pupil: lowerPupil,
        cover: lowerCover,
        slit: lowerSlit,
        clip: lowerClip,
        cx: EYE_LOWER.cx,
        cy: EYE_LOWER.cy,
      },
    ];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let frame = 0;
    let tilt = 0;
    let blinking = false;
    let blinkStart = 0;
    let blinkChain = false;
    let nextBlink = performance.now() + 1600 + Math.random() * 1400;
    let dodge = 0;
    let pointerInside = true;
    let lastPointerType = coarse ? "touch" : "mouse";
    let touchHoldUntil = 0;

    const onMove = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      lean.x = event.clientX / window.innerWidth - 0.5;
      lean.y = event.clientY / window.innerHeight - 0.5;
      pointerInside = true;
      if (event.pointerType) lastPointerType = event.pointerType;
    };

    const onDown = (event) => {
      const touchLike = coarse || event.pointerType === "touch";
      if (!touchLike || reduced || !tailRef.current) return;
      if (inkDistance(tailRef.current, event.clientX, event.clientY) <= PROXIMITY) {
        touchHoldUntil = performance.now() + TOUCH_HOLD_MS;
      }
    };

    const onLeave = () => {
      pointerInside = false;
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
      const lids = lidAmount(time);
      eyes.forEach((eye, index) => {
        const socket = eye.socket.current;
        const pupil = eye.pupil.current;
        paintLid(eye, lids);
        if (!socket || !pupil) return;
        const box = socket.getBoundingClientRect();
        const dx = pointer.x - (box.left + box.width / 2);
        const dy = pointer.y - (box.top + box.height / 2);
        // 瞳孔圖是 52×50，套在半徑 40 的 socket 上。半閉時 clip 會縮小外框，不能拿被裁過的盒子來算。
        const pupilRadius = box.width * (26 / 80);
        const max = Math.max(0, box.width / 2 - pupilRadius - 1);
        const distance = Math.hypot(dx, dy) || 1;
        const scale = Math.min(max, distance) / distance;
        const nextX = dx * scale;
        const nextY = dy * scale;
        const ease = reduced ? 1 : 0.16;
        current[index].x += (nextX - current[index].x) * ease;
        current[index].y += (nextY - current[index].y) * ease;
        if (lids < 1) pupil.style.transform = `translate(${current[index].x}px, ${current[index].y}px)`;
      });

      if (headRef.current) {
        const tiltTarget = reduced ? 0 : Math.max(-0.8, Math.min(0.8, Math.sin(time / 3600) * 0.35 + lean.x * 0.4));
        tilt += (tiltTarget - tilt) * (reduced ? 1 : 0.04);
        headRef.current.style.transform = `rotate(${tilt}deg)`;
      }

      if (tailRef.current) {
        const sway = reduced ? 0 : Math.sin(time / 3200) * 2.4;
        const nudge = reduced ? 0 : lean.x * 0.5;
        const wag = Math.max(-3, Math.min(3, sway + nudge));
        const tail = tailRef.current;
        const touchLike = coarse || lastPointerType === "touch";
        let target = 0;
        if (!reduced && time < touchHoldUntil) {
          target = 1;
        } else if (!reduced && pointerInside && !touchLike) {
          const distance = inkDistance(tail, pointer.x, pointer.y);
          if (distance < PROXIMITY) {
            const near = 1 - distance / PROXIMITY;
            target = near * near * (3 - 2 * near);
          }
        }
        if (reduced) dodge = 0;
        else dodge += (target - dodge) * (target > dodge ? EASE_OUT : EASE_RETURN);
        const width = tail.offsetWidth;
        tail.style.transform = `translate(${dodge * DODGE_X_RATIO * width}px, ${dodge * DODGE_Y}px) rotate(${wag * (1 - dodge * 0.7) + dodge * DODGE_ROT}deg)`;
      }

      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    // pointerleave 不冒泡；離開視窗時事件落在 documentElement。
    document.documentElement.addEventListener("pointerleave", onLeave);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const base = import.meta.env.BASE_URL;
  const pupil = `${base}cat-pupil.svg`;
  const light = theme === "light";
  const fur = light ? FUR.light : FUR.dark;
  const head = `${base}${light ? "cat-head-light.svg" : "cat-head.svg"}`;
  const tail = `${base}${light ? "cat-tail-light.svg" : "cat-tail.svg"}`;
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden="true">
      <div
        ref={headRef}
        className="cat-head absolute overflow-visible"
        style={{ aspectRatio: `${FACE_W} / ${FACE_H}`, transformOrigin: "0% 0%" }}
      >
        <svg
          viewBox={`${ORIGIN_X} ${ORIGIN_Y} ${FACE_W} ${FACE_H}`}
          overflow="visible"
          className="block h-full w-full overflow-visible"
        >
          <image href={head} width="698" height="698" x="0" y="0" />
          <Eye
            socketRef={upperSocket}
            pupilRef={upperPupil}
            coverRef={upperCover}
            slitRef={upperSlit}
            clipRef={upperClip}
            clipId="cat-eye-upper"
            src={pupil}
            cx={EYE_UPPER.cx}
            cy={EYE_UPPER.cy}
            d={EYE_UPPER.d}
            fur={fur}
          />
          <Eye
            socketRef={lowerSocket}
            pupilRef={lowerPupil}
            coverRef={lowerCover}
            slitRef={lowerSlit}
            clipRef={lowerClip}
            clipId="cat-eye-lower"
            src={pupil}
            cx={EYE_LOWER.cx}
            cy={EYE_LOWER.cy}
            d={EYE_LOWER.d}
            fur={fur}
          />
        </svg>
      </div>
      <img
        ref={tailRef}
        src={tail}
        alt=""
        className="absolute h-auto"
        style={{
          width: "var(--tw)",
          right: "calc(var(--tw) * var(--tx) * -1)",
          bottom: "var(--tb)",
          aspectRatio: "1070 / 336",
          transformOrigin: "100% 100%",
        }}
      />
    </div>
  );
}
