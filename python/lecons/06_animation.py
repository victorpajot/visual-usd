from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Set(valeur, time code) écrit un time sample : la valeur de l'attribut à ce time code.
#fr Ball décolle de Crate, monte, puis se repose. GetTimeSamples() rend les time codes écrits.
#en Set(value, time code) writes a time sample: the value of the attribute at that time code.
#en Ball takes off from Crate, rises, then lands again. GetTimeSamples() returns the time codes written.
ball = stage.GetPrimAtPath("/Set/Props/Ball")
translation = ball.GetAttribute("xformOp:translate")
translation.Set((0, 2, 0), 1)
translation.Set((0, 5, 0), 4)
translation.Set((0, 2, 0), 7)
print(translation.GetTimeSamples())  # [1.0, 4.0, 7.0]

#fr Get(time code) lit la valeur à ce time code. Entre deux time samples, elle est interpolée.
#fr Avant le premier et après le dernier, elle est tenue.
#en Get(time code) reads the value at that time code. Between two time samples, it is interpolated.
#en Before the first and after the last, it is held.
between = translation.Get(2)
on_sample = translation.Get(4)
after_last = translation.Get(8)
print(between, on_sample, after_last)  # (0, 3, 0) (0, 5, 0) (0, 2, 0)

#fr SetInterpolationType(type) est un réglage du stage ouvert, que le fichier n'écrit pas.
#fr Avec Held, la valeur d'un time sample est tenue jusqu'au suivant.
#en SetInterpolationType(type) is a setting of the open stage, which the file does not write.
#en With Held, the value of a time sample is held until the next one.
stage.SetInterpolationType(Usd.InterpolationTypeHeld)
held = translation.Get(2)
stage.SetInterpolationType(Usd.InterpolationTypeLinear)
print(held)  # (0, 2, 0)

#fr Get() sans time code rend la valeur par défaut : celle que la leçon précédente a écrite.
#fr Les time samples ne la remplacent pas, le fichier garde les deux.
#en Get() with no time code returns the default value: the one the previous lesson wrote.
#en The time samples do not replace it, the file keeps both.
default = translation.Get()
print(default)  # (0, 2, 0)

#fr Un attribut sans time sample rend sa valeur par défaut à tous les time codes.
#en An attribute with no time sample returns its default value at every time code.
crate = stage.GetPrimAtPath("/Set/Props/Crate")
size = crate.GetAttribute("size").Get(4)
print(size)  # 2.0

#fr La plage du plan est une métadonnée du fichier : son premier et son dernier time code.
#fr GetTimeCodesPerSecond() rend la cadence : 24 time codes par seconde tant que le fichier n'en écrit pas d'autre.
#en The range of the shot is metadata of the file: its first and its last time code.
#en GetTimeCodesPerSecond() returns the rate: 24 time codes per second as long as the file writes no other.
stage.SetStartTimeCode(1)
stage.SetEndTimeCode(7)
rate = stage.GetTimeCodesPerSecond()
print(stage.GetStartTimeCode(), stage.GetEndTimeCode(), rate)  # 1.0 7.0 24.0

#fr La place de Ball dans le monde dépend maintenant du time code.
#en The place of Ball in the world now depends on the time code.
world = UsdGeom.Xformable(ball).ComputeLocalToWorldTransform(4)
print(world.ExtractTranslation())  # (-2, 5, 0)

results = [
    translation.GetTimeSamples(),
    list(between),
    list(on_sample),
    list(after_last),
    list(held),
    list(default),
    size,
    [stage.GetStartTimeCode(), stage.GetEndTimeCode(), rate],
    list(world.ExtractTranslation()),
]

usda = stage.GetRootLayer().ExportToString()
print(usda)

#fr Save() écrit shot.usda : la leçon suivante continue cette scène.
#en Save() writes shot.usda: the next lesson carries on with this scene.
stage.Save()
