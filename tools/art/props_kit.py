"""The list every props_*.py file adds its drawings to."""
DRAWN = {}


def prop(*names, **kw):
    """@prop('bin', 'bin~1') draw(v): v counts through the names. The function returns a Can (or a Sprite)."""
    def wrap(fn):
        for v, name in enumerate(names):
            def draw(v=v):
                c = fn(v, **kw)
                return c.sprite() if hasattr(c, 'sprite') else c
            DRAWN[name] = draw
        return fn
    return wrap
