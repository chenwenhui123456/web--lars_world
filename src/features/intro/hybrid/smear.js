import * as T from 'three';

export function attachSmear(material) {
 const history = {
   pastA:{value:new T.Vector3()},pastB:{value:new T.Vector3()},pastC:{value:new T.Vector3()},
   trailing:{value:new T.Vector3(1,0,0)}, pulse:{value:0}
 };
 material.onBeforeCompile = shader => {
   Object.assign(shader.uniforms,history);
   shader.vertexShader = 'uniform vec3 pastA,pastB,pastC,trailing;uniform float pulse;\n'+shader.vertexShader;
   shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float tail = smoothstep(-.12,.58,dot(position,trailing));
    float a = tail * .94;
    float b = 1. - a;
    vec3 flow = 3.*b*b*a*pastA + 3.*b*a*a*pastB + a*a*a*pastC;
    transformed += flow*(1.-.17*abs(position.y));
    transformed.x += pulse * position.y * (.27 + tail*.45);
    transformed.y += pulse * (position.x*position.x-.11)*.32;
   `);
 };
 material.customProgramCacheKey=()=> 'lars-v2-glyph-smear';
 return history;
}

export function sampleSmear(uniforms,object,now,path,localTime,pulse) {
 const inverse=object.quaternion.clone().invert();
 for(const [key,offset] of [['pastA',.024],['pastB',.052],['pastC',.092]]) {
   const delta=path(localTime-offset).sub(now).applyQuaternion(inverse);
   // Prevent a thin, disconnected tail if the timeline jumps across the start beat.
   delta.clampLength(0,.68);
   uniforms[key].value.copy(delta);
 }
 const tail=uniforms.pastC.value;
 uniforms.trailing.value.set(tail.x,tail.y,0);
 if(uniforms.trailing.value.lengthSq()<.00001)uniforms.trailing.value.set(1,0,0);
 else uniforms.trailing.value.normalize();
 uniforms.pulse.value=pulse;
}
