"""TEST-ONLY fixture: builds a tiny synthetic ONNX model (global-average-pool -> matmul) without the `onnx`
package, to exercise the real onnxruntime code path. It classifies dominant colour (Red/Green/Blue) and is
never part of the product."""
import json
import struct
from pathlib import Path


def _varint(n: int) -> bytes:
    out = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        out.append(b | (0x80 if n else 0))
        if not n:
            return bytes(out)


def _f_varint(field, v): return _varint(field << 3) + _varint(v)
def _f_bytes(field, b): return _varint(field << 3 | 2) + _varint(len(b)) + b
def _f_str(field, s): return _f_bytes(field, s.encode())


def _value_info(name, dims):
    shape = b"".join(_f_bytes(1, _f_str(2, d) if isinstance(d, str) else _f_varint(1, d)) for d in dims)
    tensor_type = _f_varint(1, 1) + _f_bytes(2, shape)               # elem_type=FLOAT, shape
    return _f_str(1, name) + _f_bytes(2, _f_bytes(1, tensor_type))


def _node(op, inputs, outputs, name, perm=None):
    attr = b""
    if perm is not None:  # AttributeProto: name=1, type=20 (INTS=7), ints=8
        attr = _f_bytes(5, _f_str(1, "perm") + _f_varint(20, 7) + b"".join(_f_varint(8, v) for v in perm))
    return (b"".join(_f_str(1, i) for i in inputs) + b"".join(_f_str(2, o) for o in outputs) +
            _f_str(3, name) + _f_str(4, op) + attr)


def build_color_model(path: Path, size: int, nhwc: bool = False, softmax: bool = False, gain: float = 5.0) -> None:
    n_cls = 3
    w = [gain if i == j else 0.0 for i in range(3) for j in range(n_cls)]            # 3x3 scaled identity
    init = b"".join(_f_varint(1, d) for d in (3, n_cls)) + _f_varint(2, 1) + _f_str(8, "W") + \
        _f_bytes(9, struct.pack("<9f", *w))
    nodes = []
    src = "input"
    if nhwc:
        nodes.append(_node("Transpose", ["input"], ["nchw"], "tr", perm=[0, 3, 1, 2]))
        src = "nchw"
    nodes += [_node("GlobalAveragePool", [src], ["gap"], "gap"), _node("Flatten", ["gap"], ["flat"], "flat"),
              _node("MatMul", ["flat", "W"], ["pre" if softmax else "logits"], "mm")]
    if softmax:
        nodes.append(_node("Softmax", ["pre"], ["logits"], "sm"))
    in_dims = ["batch", size, size, 3] if nhwc else ["batch", 3, size, size]
    graph = (b"".join(_f_bytes(1, n) for n in nodes) +
             _f_str(2, "color_clf") + _f_bytes(5, init) +
             _f_bytes(11, _value_info("input", in_dims)) +
             _f_bytes(12, _value_info("logits", ["batch", n_cls])))
    model = _f_varint(1, 8) + _f_str(2, "test") + _f_bytes(7, graph) + _f_bytes(8, _f_varint(2, 13))
    path.write_bytes(model)


def build_color_bundle(root: Path, size: int = 32, resize: int = 36, keras_style: bool = False) -> Path:
    """keras_style=True mimics the Keras model contract: NHWC raw 0-255 input, squash resize, softmax output."""
    bundle = root / ("bundle_keras" if keras_style else "bundle")
    bundle.mkdir(parents=True, exist_ok=True)
    if keras_style:
        build_color_model(bundle / "model.onnx", size, nhwc=True, softmax=True, gain=0.05)
        (bundle / "labels.json").write_text(json.dumps({"class_names": ["Red", "Green", "Blue"]}))
        (bundle / "preprocessing.json").write_text(json.dumps(
            {"mode": "squash", "size": size, "interpolation": "bilinear_tf", "mean": None, "std": None,
             "layout": "NHWC", "model_output": "probabilities"}))
        return bundle
    build_color_model(bundle / "model.onnx", size)
    (bundle / "labels.json").write_text(json.dumps({"class_names": ["Red", "Green", "Blue"]}))
    (bundle / "preprocessing.json").write_text(json.dumps(
        {"resize": resize, "crop": size, "interpolation": "bilinear",
         "mean": [0.485, 0.456, 0.406], "std": [0.229, 0.224, 0.225]}))
    return bundle
