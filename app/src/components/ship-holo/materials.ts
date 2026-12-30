type Three = typeof import('three')

// materials: painted metal, glass where the model has it (by name, or a see-through colour), and the hologram,
// a cyan glow on the hull's edges seen side on
export function holoMaterials(THREE: Three) {
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x58616d,
    metalness: 0.75,
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.8,
    side: THREE.DoubleSide,
  })
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0b1620,
    metalness: 0.2,
    roughness: 0.04,
    clearcoat: 1,
    transparent: true,
    opacity: 0.7,
    envMapIntensity: 1.8,
    side: THREE.DoubleSide,
  })
  const glow = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(0x46d3ea) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 tint; varying vec3 vN; varying vec3 vV;
      void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0); gl_FragColor = vec4(tint * (0.025 + 0.8 * f), 1.0); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  // the site's look: near black metal, a cyan tinted canopy, and the hull's creases drawn as thin cyan lines
  const gunmetal = new THREE.MeshPhysicalMaterial({
    color: 0x161c25,
    metalness: 0.9,
    roughness: 0.32,
    clearcoat: 0.4,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  // a cyan rim along the silhouette in the metal's own pass, drawing every hull, even the biggest, at no extra cost
  gunmetal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      'gl_FragColor.rgb += vec3(0.27, 0.83, 0.92) * 0.5 * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);\n#include <dithering_fragment>',
    )
  }
  const tinted = new THREE.MeshPhysicalMaterial({
    color: 0x0d8ca5,
    metalness: 0.3,
    roughness: 0.05,
    clearcoat: 1,
    transparent: true,
    opacity: 0.55,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
  })
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x46d3ea, transparent: true, opacity: 0.45 })
  return { paint, glass, glow, gunmetal, tinted, edgeMat }
}
