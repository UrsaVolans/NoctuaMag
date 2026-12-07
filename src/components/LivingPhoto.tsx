import { useEffect, useRef, useState } from "react";

// Живое фото: туман плывёт, свет дышит, ближнее и дальнее сдвигаются при
// наклоне. «Глубина» пока угадывается по яркости.
const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p*0.5+0.5; uv.y = 1.0-uv.y; gl_Position = vec4(p,0,1); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D img; uniform float t; uniform vec2 tilt; uniform float aspectFix; uniform vec2 cover;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int k=0;k<5;k++){ v+=a*n(p); p*=2.03; a*=0.5; } return v; }
void main(){
  float z = 1.06 + 0.04*sin(t*0.07);
  vec2 base = (uv-0.5)*cover + 0.5;
  vec2 c = (base-0.5)/z + 0.5 + vec2(0.012*sin(t*0.05), 0.008*cos(t*0.04));
  vec3 blurred = textureLod(img, c, 5.0).rgb;
  float far = dot(blurred, vec3(0.299,0.587,0.114));
  float depth = 1.0 - far;
  vec2 q = c + tilt * (depth - 0.45) * 0.035;
  vec3 col = texture(img, q).rgb;
  vec2 fp = vec2(q.x*aspectFix, q.y)*2.2;
  float fog = fbm(fp + vec2(t*0.035, t*0.012)) * fbm(fp*1.7 - vec2(t*0.02, 0.0));
  col = mix(col, vec3(0.93,0.93,0.95), fog * 0.35 * smoothstep(0.2, 0.9, far));
  col *= 1.0 + 0.05*sin(t*0.6 + q.x*3.0) * far;
  float vig = smoothstep(0.95, 0.35, length(uv-0.5));
  o = vec4(col * mix(0.85, 1.0, vig), 1.0);
}`;

export function LivingPhoto({
  src,
  alt,
  ratio = "3 / 2",
  credit,
  caption = true,
}: {
  src: string;
  alt: string;
  ratio?: string;
  credit?: React.ReactNode;
  caption?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const cv = canvas.current;
    const gl = cv?.getContext("webgl2");
    if (!cv || !gl) {
      setFailed(true);
      return;
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sh = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "t");
    const uTilt = gl.getUniformLocation(prog, "tilt");
    const uAsp = gl.getUniformLocation(prog, "aspectFix");
    const uCover = gl.getUniformLocation(prog, "cover");
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      tilt.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      tilt.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      tilt.tx = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 25));
      tilt.ty = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 25));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(cv);
    const img = new Image();
    if (/^https:/.test(src)) img.crossOrigin = "anonymous";
    img.onload = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const imgAsp = img.naturalWidth / img.naturalHeight;
      const start = performance.now();
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(cv.clientWidth * dpr);
        const hh = Math.round(cv.clientHeight * dpr);
        if (!w || !hh) return;
        if (cv.width !== w || cv.height !== hh) {
          cv.width = w;
          cv.height = hh;
          gl.viewport(0, 0, w, hh);
        }
        const boxAsp = w / hh;
        const cover = boxAsp > imgAsp ? [1, imgAsp / boxAsp] : [boxAsp / imgAsp, 1];
        tilt.x += (tilt.tx - tilt.x) * 0.05;
        tilt.y += (tilt.ty - tilt.y) * 0.05;
        gl.uniform1f(uT, calm ? 0 : (now - start) / 1000);
        gl.uniform2f(uTilt, calm ? 0 : tilt.x, calm ? 0 : tilt.y);
        gl.uniform1f(uAsp, boxAsp);
        gl.uniform2f(uCover, cover[0], cover[1]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      raf = requestAnimationFrame(frame);
    };
    img.onerror = () => setFailed(true);
    img.src = src;
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [src]);
  return (
    <figure className="living" style={{ "--ratio": ratio } as React.CSSProperties}>
      {failed ? (
        <img className="kenburns-img" src={src} alt={alt} />
      ) : (
        <canvas ref={canvas} role="img" aria-label={alt || "Иллюстрация"} />
      )}
      {caption && (alt || credit) && <figcaption>{credit ?? alt}</figcaption>}
    </figure>
  );
}
