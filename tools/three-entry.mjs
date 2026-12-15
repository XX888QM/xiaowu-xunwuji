// 只导出游戏用得到的 three 成员，打成一个 CommonJS 文件（微信小游戏只认 require）。
// 需要新成员就加在这里，然后 node tools/build.mjs。
export {
  Scene, Group, Mesh, Sprite, Object3D, Color, Fog,
  PerspectiveCamera, OrthographicCamera,
  WebGLRenderer,
  HemisphereLight, DirectionalLight, AmbientLight, PointLight, SpotLight,
  MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, MeshToonMaterial, SpriteMaterial,
  BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, PlaneGeometry,
  CircleGeometry, RingGeometry, LatheGeometry, CapsuleGeometry, ExtrudeGeometry, ShapeGeometry,
  TubeGeometry, OctahedronGeometry, IcosahedronGeometry, DodecahedronGeometry,
  BufferGeometry, BufferAttribute, Float32BufferAttribute,
  Shape, Path, CatmullRomCurve3, QuadraticBezierCurve3, CubicBezierCurve3, LineCurve3,
  Vector2, Vector3, Matrix4, Quaternion, Euler, Box3, Sphere, Raycaster, MathUtils,
  Texture, CanvasTexture, DataTexture, RedFormat, NearestFilter, UnsignedByteType,
  PCFSoftShadowMap, PCFShadowMap, SRGBColorSpace, LinearSRGBColorSpace,
  NoToneMapping, NeutralToneMapping, ACESFilmicToneMapping,
  FrontSide, BackSide, DoubleSide, NoBlending,
  WebGLRenderTarget, HalfFloatType,
  LinearFilter, LinearMipmapLinearFilter, ClampToEdgeWrapping, RepeatWrapping,
} from 'three'
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
