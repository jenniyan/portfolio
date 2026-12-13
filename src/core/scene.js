// Renderer, cameras, composer: the stuff every world/floor gets drawn into.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { $, TOUCH } from './dom.js';

export const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2));   // phone GPUs choke on full-res retina
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 320);
camera.rotation.order = 'YXZ';
scene.add(camera);
export const HEMI_DEFAULT = 1.5;
export const hemi = new THREE.HemisphereLight(0xfff0dc, 0xffc9a0, HEMI_DEFAULT);   // warm, cozy ambient
scene.add(hemi);

// separate scene for hands + held item, drawn on top so they never clip into walls
export const handScene = new THREE.Scene(), handCam = new THREE.PerspectiveCamera(72, 1, .01, 10);
handScene.add(new THREE.HemisphereLight(0xfff0dc, 0xffc9a0, 1.7));
{ const hl = new THREE.DirectionalLight(0xffffff, 1.1); hl.position.set(-.5, 1, .6); handScene.add(hl); }

// post-processing: soft bloom + warm grade + vignette (press Q for the fast path)
export const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
{ const hp = new RenderPass(handScene, handCam); hp.clear = false; hp.clearDepth = true; composer.addPass(hp); }
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .22, .6, .9));
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float d = distance(vUv, vec2(.5));
      c.rgb *= 1.0 - smoothstep(.35, .95, d) * .32;
      c.rgb = mix(vec3(dot(c.rgb, vec3(.299, .587, .114))), c.rgb, 1.12) * vec3(1.03, 1.0, .96);
      gl_FragColor = c; }`,
}));
composer.addPass(new OutputPass());
export function resize() { renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight); camera.aspect = handCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); handCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
scene.background = new THREE.Color(0x1a1410);
