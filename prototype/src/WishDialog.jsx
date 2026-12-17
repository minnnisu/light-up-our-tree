import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { normalizeWish, validWish, wishCharacters, wishPatterns, WISH_LIMIT } from './wish.js';
import { paintWishFace, WISH_FACE_SIZE } from './wishFace.js';

export function WishDialog({ onCancel, onConfirm }) {
  const dialog = useRef(null);
  const face = useRef(null);
  const [text, setText] = useState('');
  const [pattern, setPattern] = useState(wishPatterns[0].id);
  const message = normalizeWish(text);
  const length = wishCharacters(message).length;
  const wish = { text: message, pattern };
  const canPlace = validWish(wish);

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const canvas = face.current;
    const preview = { text: wishCharacters(message).slice(0, WISH_LIMIT).join(''), pattern };
    paintWishFace(canvas, preview);
    let active = true;
    document.fonts.load('32px Jua', preview.text).then(() => {
      if (active) paintWishFace(canvas, preview);
    }).catch(() => {});
    return () => { active = false; };
  }, [message, pattern]);

  return <dialog ref={dialog} className="wish-dialog" aria-labelledby="wish-title"
    onCancel={event => { event.preventDefault(); onCancel(); }}>
    <form onSubmit={event => { event.preventDefault(); if (canPlace) onConfirm(wish); }}>
      <h2 id="wish-title">소원 오너먼트</h2>
      <canvas ref={face} className="wish-face" width={WISH_FACE_SIZE} height={WISH_FACE_SIZE} aria-hidden="true"/>
      <label htmlFor="wish-text">장식에 남길 문장</label>
      <textarea id="wish-text" autoFocus rows={2} maxLength={256} value={text} aria-describedby="wish-length"
        placeholder="우리 모두 행복한 크리스마스!"
        onChange={event => setText(event.target.value)}/>
      <div id="wish-length" className="wish-length">
        {!canPlace && length > 0 && <span>문장을 조금 줄여주세요.</span>}
        <span>{length}/{WISH_LIMIT}자</span>
      </div>
      <fieldset>
        <legend>테두리 무늬</legend>
        <div className="wish-patterns">
          {wishPatterns.map(option => <label key={option.id}>
            <input type="radio" name="wish-pattern" value={option.id} checked={pattern === option.id}
              onChange={() => setPattern(option.id)}/>
            <span>{option.label}</span>
          </label>)}
        </div>
      </fieldset>
      <div className="wish-actions">
        <button type="button" onClick={onCancel}>취소</button>
        <button type="submit" disabled={!canPlace}>배치하기</button>
      </div>
    </form>
  </dialog>;
}
