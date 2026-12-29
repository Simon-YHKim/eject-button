# Loaded by LLDB: writes down what the touch handler of React Native does, without stopping the app.
import lldb, time
NAMES = ['touchesBegan:withEvent:', 'touchesMoved:withEvent:', 'touchesEnded:withEvent:', 'touchesCancelled:withEvent:',
         '_cancelTouches', 'reset', 'gestureRecognizer:shouldRecognizeSimultaneouslyWithGestureRecognizer:']
def say(frame, loc, extra, internal):
    name = frame.GetFunctionName() or '?'
    text = ''
    if 'Simultaneously' in name:
        other = frame.FindRegister('x3').GetValue()
        o = lldb.SBExpressionOptions(); o.SetLanguage(lldb.eLanguageTypeObjC_plus_plus); o.SetTimeoutInMicroSeconds(500000)
        text = frame.EvaluateExpression('(const char *)[(id)[(id)%s description] UTF8String]' % other, o).GetSummary() or ''
    print('%.3f %s %s' % (time.time(), name, text[:300]), flush=True)
    return False
def __lldb_init_module(debugger, internal):
    target = debugger.GetSelectedTarget()
    for name in NAMES:
        b = target.BreakpointCreateByName('-[RCTSurfaceTouchHandler %s]' % name)
        print(name, b.GetNumLocations(), flush=True)
        b.SetScriptCallbackFunction('touch.say')
