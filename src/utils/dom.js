function createElement(tag, className, text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function clearElement(element) {
  element.replaceChildren();
}

function setImageWithFallback(img, src, fallbackClass) {
  img.src = src;
  img.onerror = () => {
    img.remove();
    if (fallbackClass) img.parentElement?.classList.add(fallbackClass);
  };
}
