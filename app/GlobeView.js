'use client';
import { useEffect, useMemo, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';

// Black-and-white map: white = water, black = land
const MASK = 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-water.png';

// Blue ocean, lime land, black outlines
const COLORS = { ocean: '#7fd1bd', shallow: '#a9e3d5', land: '#98ff98', outline: '#000000', background: '#f4f7d0' };

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vView = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

// Cel shading: flat colours and hard-edged shadow steps instead of smooth light
const fragmentShader = `
  uniform sampler2D mask;
  uniform vec3 ocean;
  uniform vec3 shallow;
  uniform vec3 land;
  uniform vec3 outline;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  float water(vec2 offset) {
    return step(0.5, texture2D(mask, vUv + offset).r);
  }

  void main() {
    float isWater = water(vec2(0.0));

    // How much water is around this point, at a short and a longer distance
    vec2 near = vec2(0.0012, 0.0024);
    vec2 far = vec2(0.005, 0.01);
    float nearby = water(vec2(near.x, 0.0)) + water(vec2(-near.x, 0.0)) +
                   water(vec2(0.0, near.y)) + water(vec2(0.0, -near.y));
    float wide = min(min(water(vec2(far.x, 0.0)), water(vec2(-far.x, 0.0))),
                     min(water(vec2(0.0, far.y)), water(vec2(0.0, -far.y))));

    vec3 sea = mix(shallow, ocean, wide);
    vec3 color = mix(land, sea, isWater);

    // Black coastline where land and water meet
    bool coast = (isWater > 0.5 && nearby < 3.5) || (isWater < 0.5 && nearby > 0.5);
    if (coast) color = outline;

    // Three flat bands of light
    float light = dot(vNormal, normalize(vec3(-0.45, 0.55, 0.7)));
    float band = light > 0.55 ? 1.0 : (light > 0.15 ? 0.78 : 0.6);
    color *= band;

    // Black outline around the edge of the globe
    float facing = dot(normalize(vNormal), normalize(vView));
    if (facing < 0.24) color = outline;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Pin colours that stay readable on lime and blue
function pinColor(d) {
  if (d.kind === 'music') return '#ff3d9a'; // music: pink
  return d.color || '#8b4dff';              // news: colour of its category
}

export default function GlobeView({ globeRef, points, onSelect }) {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      mask: { value: new THREE.TextureLoader().load(MASK) },
      ocean: { value: new THREE.Color(COLORS.ocean) },
      shallow: { value: new THREE.Color(COLORS.shallow) },
      land: { value: new THREE.Color(COLORS.land) },
      outline: { value: new THREE.Color(COLORS.outline) }
    },
    vertexShader,
    fragmentShader
  }), []);

  useEffect(() => {
    const resize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  return (
    <div className="globe">
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        rendererConfig={{ preserveDrawingBuffer: true, antialias: true }}
        backgroundColor="rgba(0,0,0,0)"
        globeMaterial={material}
        showAtmosphere={false}
        onGlobeReady={() => {
          // Wait one frame: the ref may not be set at the moment the globe reports ready
          requestAnimationFrame(() => {
            const controls = globeRef.current?.controls();
            if (!controls) return;
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.4;
          });
        }}
        pointsData={points}
        pointColor={pinColor}
        pointRadius="size"
        pointAltitude={0.05}
        pointLabel={d => escapeHtml(d.text)}
        onPointClick={onSelect}
      />
    </div>
  );
}