import React from 'react';
import {AbsoluteFill, Audio, Composition, Img, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';

function Shot({scene, names}) {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, Math.min(12, scene.durationFrames)], [1, 0], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{backgroundColor: '#122129', color: '#f1f8f4', justifyContent: 'center', padding: '8%', gap: '4%', containerType: 'size'}}>
    {scene.assets.filter(id => Object.hasOwn(names, id)).map(id =>
      <Img key={id} src={staticFile(names[id])} style={{maxHeight: '52%', objectFit: 'contain'}} />)}
    <div style={{fontFamily: 'sans-serif', fontWeight: 700, fontSize: '8cqmin', transform: 'translateY(' + enter * 18 + 'px)'}}>
      {scene.text}
    </div>
  </AbsoluteFill>;
}

function Video({board, tracks, names}) {
  return <AbsoluteFill>
    {board.scenes.map(scene => <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationFrames}>
      <Shot scene={scene} names={names} />
    </Sequence>)}
    {tracks.map(({asset, startFrame, volume}, i) => (
      <Sequence key={i} from={startFrame} layout="none">
        <Audio src={staticFile(names[asset])} volume={volume} />
      </Sequence>
    ))}
  </AbsoluteFill>;
}

registerRoot(() => <Composition id="Motion" component={Video} durationInFrames={30} fps={30} width={1920} height={1080}
  calculateMetadata={({props}) => ({durationInFrames: props.board.durationFrames, fps: props.board.fps,
    width: props.width, height: props.height})} />);

