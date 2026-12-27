"""Extinguisher powder as a shader layer: the clue every exhibit depends on."""

from __future__ import annotations

import math

POWDER = (0.60, 0.61, 0.605, 1)


def dust(mat, amount=0.5, scale=9.0, gap=None):
    """Lay extinguisher powder over upward faces. `gap` = (x, y, angle) leaves a pin-shaped hole."""
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    geo, split = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeSeparateXYZ")
    links.new(geo.outputs["Normal"], split.inputs[0])

    def math_node(kind, a, b=0.0, c=0.0):
        node = nodes.new("ShaderNodeMath")
        node.operation = kind
        for sock, val in zip(node.inputs, (a, b, c), strict=False):
            if isinstance(val, int | float):
                sock.default_value = val
            else:
                links.new(val, sock)
        return node.outputs[0]

    def ramp(x, low, high):
        node = nodes.new("ShaderNodeMapRange")
        node.interpolation_type = "SMOOTHSTEP"
        links.new(x, node.inputs["Value"])
        node.inputs["From Min"].default_value, node.inputs["From Max"].default_value = low, high
        return node.outputs["Result"]

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = scale, 9
    links.new(geo.outputs["Position"], noise.inputs["Vector"])
    grain = nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 260, 3
    links.new(geo.outputs["Position"], grain.inputs["Vector"])
    up = ramp(split.outputs["Z"], 0.25, 0.8)
    # drifts decide how thick it lies, grain breaks the edges up into specks
    drift = ramp(noise.outputs["Fac"], 0.50 - amount * 0.42, 1.02 - amount * 0.42)
    speck = math_node("ADD", math_node("MULTIPLY", grain.outputs["Fac"], 1.5), -0.75)
    fac = math_node("MULTIPLY", up, ramp(math_node("ADD", drift, speck), 0.18, 0.62))
    if amount >= 1:  # untouched: an unbroken coat, only varying a little in thickness
        fac = math_node("MULTIPLY", up, ramp(noise.outputs["Fac"], -0.6, 0.6))
    fac = math_node("MULTIPLY", fac, 0.93)
    if gap:
        spot = nodes.new("ShaderNodeSeparateXYZ")
        links.new(geo.outputs["Position"], spot.inputs[0])
        dx = math_node("SUBTRACT", spot.outputs["X"], gap[0])
        dy = math_node("SUBTRACT", spot.outputs["Y"], gap[1])
        cos, sin = math.cos(gap[2]), math.sin(gap[2])
        u = math_node("ADD", math_node("MULTIPLY", dx, cos), math_node("MULTIPLY", dy, sin))
        v = math_node("SUBTRACT", math_node("MULTIPLY", dy, cos), math_node("MULTIPLY", dx, sin))
        u, v = math_node("ABSOLUTE", u), math_node("ABSOLUTE", v)
        shapes = []
        for half_u, half_v in ((0.125, 0.027), (0.205, 0.012)):
            shapes.append(
                math_node(
                    "MAXIMUM", math_node("SUBTRACT", u, half_u), math_node("SUBTRACT", v, half_v)
                )
            )
        edge = math_node("MINIMUM", *shapes)
        near = math_node(
            "SUBTRACT", 1, ramp(edge, 0.03, 0.13)
        )  # solid around the gap, so its shape reads
        fac = math_node("MAXIMUM", fac, math_node("MULTIPLY", near, 0.9))
        fac = math_node("MULTIPLY", fac, ramp(edge, -0.002, 0.005))
    for name, target in (("Base Color", POWDER), ("Roughness", 0.95), ("Metallic", 0.0)):
        sock = bsdf.inputs[name]
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA" if name == "Base Color" else "FLOAT"
        kind = "RGBA" if name == "Base Color" else "VALUE"
        ports = [s for s in mix.inputs if s.type == kind and s.name in "AB"]
        links.new(fac, mix.inputs["Factor"])
        if sock.is_linked:
            links.new(sock.links[0].from_socket, ports[0])
        else:
            ports[0].default_value = sock.default_value
        ports[1].default_value = target
        links.new(next(o for o in mix.outputs if o.type == kind), sock)
    return mat
