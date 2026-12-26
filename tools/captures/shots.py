"""Captures de usdview pour les leçons. Ce fichier est le --testScript de `testusdview` (voir run.sh).

usdview ouvre le fichier .usda d'une leçon, tel que le mini moteur l'écrit (fixtures/lecons.json), et ce
script enregistre l'image d'un panneau à la fois, recadrée sur ce que la leçon montre :
 - leçon « stage » : l'arbre des prims ;
 - leçon « attributes » : les propriétés de /Set/Props/Ball, puis trois lignes de /Set/Props/Crate où une
   valeur écrite côtoie deux fallbacks ;
 - leçon « paths » : le champ qui affiche le path du prim sélectionné, avec l'arbre placé dessous, puis
   l'arbre seul, pour sa colonne Vis ;
 - leçon « schemas » : l'arbre des prims, pour sa colonne Type (Xform, Sphere, Cube, Cylinder, Scope) ;
 - leçon « transforms » : les lignes xformOp de /Set/Pole et sa liste xformOpOrder, puis la ligne
   « Local to World Xform » de /Set/Props/Ball, que usdview calcule ;
 - leçon « layer » : l'onglet Layer Stack pour /Set/Props/Crate, le layer qui parle du prim et le path où il en parle ;
 - leçon « session » : après Make Invisible sur /Set/Pole, l'onglet Layer Stack de son attribut visibility, où le
   session layer arrive en haut, sans nom de fichier ;
 - leçon « references » : l'onglet Composition de /Set/Props/Barrel1, les layers du plan puis le fichier référencé ;
 - leçon « primvars » : l'onglet Meta Data de l'attribut primvars:displayColor de /Set/Ground, avec son interpolation ;
 - leçon « purpose » : le menu Display Purposes (Guide, Proxy, Render), tel qu'il est à l'ouverture ;
 - leçon « kinds » : l'onglet Meta Data de /Set/Props/Barrel1, avec son kind ;
 - leçon « livrps » : l'onglet Composition de /Set/Props/Sign, ses six arcs du plus fort au plus faible ;
 - leçon « specializes » : l'onglet Composition de /Set/Props/Barrel3/Body, avec les arcs specialize ;
 - leçon « inherits » : l'onglet Composition de /Set/Props/Cone, avec l'arc inherit vers /_class_Prop ;
 - leçon « variants » : l'onglet Meta Data de /Set/Tree1, où le variant choisi se lit dans une liste déroulante ;
 - leçon « payloads » : l'arbre des prims après Unload sur /Set/Tree1 ;
 - leçon « animation » : au time code 4, les lignes xformOp:translate (time samples) et xformOpOrder (valeur
   par défaut) de /Set/Props/Ball, puis la barre de temps du bas de la fenêtre.

Les images sont versionnées dans public/captures : la CI ne lance pas usdview.
"""

import os
import time

from pxr.Usdviewq.qt import QtCore, QtWidgets

LESSON = os.environ["CAPTURE_LESSON"]
OUT = os.environ["CAPTURE_OUT"]


def settle(seconds=0.6):
    """Laisse Qt finir de dessiner."""
    end = time.time() + seconds
    while time.time() < end:
        QtWidgets.QApplication.processEvents()
        time.sleep(0.02)


def save(widget, name, rect=None):
    pixmap = widget.grab(rect) if rect else widget.grab()
    path = os.path.join(OUT, name)
    pixmap.save(path)
    print("capture", path, pixmap.width(), "x", pixmap.height())


def rows_of(view):
    """Les lignes d'une liste de usdview, dans l'ordre de l'affichage : {texte de la colonne du nom: item}."""
    rows = {}
    iterator = QtWidgets.QTreeWidgetItemIterator(view)
    while iterator.value():
        item = iterator.value()
        # Colonne 0 pour l'arbre des prims, colonne 1 pour les propriétés (la 0 porte l'icône du genre).
        rows[item.text(1) if view.columnCount() == 3 and item.text(0) == "" else item.text(0)] = item
        iterator += 1
    return rows


def fit_height(view, first, last):
    """Donne à la liste la hauteur exacte des lignes `first` à `last`, en-tête compris, et la cale sur `first`."""
    view.verticalScrollBar().setValue(0)
    settle(0.2)
    row = view.visualItemRect(first).height()
    count = (view.visualItemRect(last).top() - view.visualItemRect(first).top()) // row + 1
    view.setFixedHeight(view.header().height() + count * row + 2 * view.frameWidth())
    settle(0.2)
    view.scrollToItem(first, QtWidgets.QAbstractItemView.ScrollHint.PositionAtTop)
    settle(0.3)


def shoot_prim_tree(app, name="stage-prim-tree.png"):
    view = app._ui.primView
    view.expandAll()
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    # Nom, type, visibilité : la colonne des guides ne sert pas ici.
    view.setColumnHidden(3, True)
    view.setFixedWidth(380)
    view.setColumnWidth(0, 230)
    # Toutes les lignes, dans l'ordre : deux prims peuvent porter le même nom.
    rows = []
    iterator = QtWidgets.QTreeWidgetItemIterator(view)
    while iterator.value():
        rows.append(iterator.value())
        iterator += 1
    fit_height(view, rows[0], rows[-1])
    save(view, name)


def shoot_properties(app):
    view = app._ui.propertyView
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setFixedWidth(430)
    view.setColumnWidth(0, 34)
    view.setColumnWidth(1, 176)
    rows = rows_of(view)
    # Les premières lignes sont calculées par usdview (boîte englobante, matrice…) : la capture commence
    # au premier attribut du prim.
    fit_height(view, rows["doubleSided"], rows["xformOpOrder"])
    save(view, "attributes-properties.png")
    # Crate, trois lignes voisines : purpose et visibility gardent leur fallback, size est écrit dans le fichier.
    app._dataModel.selection.setPrimPath("/Set/Props/Crate")
    settle(0.8)
    rows = rows_of(view)
    view.scrollToItem(rows["visibility"])
    settle(0.3)
    top = view.visualItemRect(rows["purpose"])
    bottom = view.visualItemRect(rows["visibility"])
    offset = view.viewport().mapTo(view, QtCore.QPoint(0, 0))
    rect = QtCore.QRect(0, offset.y() + top.top(), view.width(), bottom.bottom() - top.top() + 1)
    save(view, "attributes-authored-fallback.png", rect)


def shoot_prim_path(app):
    view = app._ui.primView
    field = app._ui.currentPathWidget
    view.expandAll()
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setColumnHidden(3, True)
    view.setFixedWidth(380)
    view.setColumnWidth(0, 230)
    rows = list(rows_of(view).values())
    settle(0.3)
    # Le champ du path occupe toute la largeur de la fenêtre : la capture le prend sur la largeur de l'arbre,
    # du haut du champ au bas de la dernière ligne de l'arbre. L'arbre garde ici sa hauteur, pour rester
    # collé sous son menu.
    window = app._mainWindow
    top = field.mapTo(window, QtCore.QPoint(0, 0))
    last = view.viewport().mapTo(window, QtCore.QPoint(0, view.visualItemRect(rows[-1]).bottom() + 1))
    right = view.mapTo(window, QtCore.QPoint(view.width(), 0))
    save(window, "paths-prim-path.png", QtCore.QRect(top.x(), top.y(), right.x() - top.x(), last.y() - top.y()))
    # Sans sélection, la colonne Vis se lit seule : I pour Props, V en italique estompé pour ses enfants.
    app._dataModel.selection.clearPrims()
    fit_height(view, rows[0], rows[-1])
    settle(0.4)
    save(view, "paths-visibility.png")


def rows_rect(view, first, last):
    """Le rectangle des lignes `first` à `last` d'une liste, dans les coordonnées de la liste."""
    top = view.visualItemRect(first)
    bottom = view.visualItemRect(last)
    offset = view.viewport().mapTo(view, QtCore.QPoint(0, 0))
    return QtCore.QRect(0, offset.y() + top.top(), view.width(), bottom.bottom() - top.top() + 1)


def shoot_transforms(app):
    view = app._ui.propertyView
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setFixedWidth(510)
    view.setColumnWidth(0, 34)
    view.setColumnWidth(1, 156)
    # Les trois ops de Pole et sa liste : scale est écrit, la liste ne le nomme pas.
    rows = rows_of(view)
    view.scrollToItem(rows["xformOpOrder"])
    settle(0.3)
    save(view, "transforms-xformops.png", rows_rect(view, rows["xformOp:rotateXYZ"], rows["xformOpOrder"]))
    # Ball : la matrice que usdview calcule, ancêtres compris. Sa dernière ligne porte la position dans le monde.
    app._dataModel.selection.setPrimPath("/Set/Props/Ball")
    settle(0.8)
    rows = rows_of(view)
    view.scrollToItem(rows["Local to World Xform"])
    settle(0.3)
    save(view, "transforms-local-to-world.png", rows_rect(view, rows["Local to World Xform"], rows["Local to World Xform"]))


def shoot_animation(app):
    window = app._mainWindow
    app.setFrame(4)
    settle(0.8)
    view = app._ui.propertyView
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setFixedWidth(430)
    view.setColumnWidth(0, 34)
    view.setColumnWidth(1, 176)
    rows = rows_of(view)
    view.scrollToItem(rows["xformOpOrder"])
    settle(0.3)
    save(view, "animation-time-samples.png", rows_rect(view, rows["xformOp:translate"], rows["xformOpOrder"]))
    # La barre de temps : la plage du stage de part et d'autre du curseur, le time code courant à droite.
    # Fenêtre étroite, pour que les champs restent lisibles sur un téléphone.
    # Les panneaux du haut imposent une fenêtre large : ils sont masqués le temps de la capture.
    app._ui.topBottomSplitter.hide()
    settle(0.3)
    window.setFixedSize(520, window.menuBar().height() + 150)
    settle(0.8)
    ui = app._ui
    top = ui.rangeBegin.mapTo(window, QtCore.QPoint(0, 0)).y()
    bottom = ui.frameField.mapTo(window, QtCore.QPoint(0, ui.frameField.height())).y()
    bottom = max(bottom, ui.rangeBegin.mapTo(window, QtCore.QPoint(0, ui.rangeBegin.height())).y())
    save(window, "animation-timeline.png", QtCore.QRect(0, top - 6, window.width(), bottom - top + 12))


def shoot_layer_stack(app, name, path_width=150):
    """L'onglet Layer Stack du prim ou de l'attribut sélectionné : une ligne par layer qui parle de lui, du plus fort au plus faible."""
    app._ui.propertyInspector.setCurrentIndex(2)
    settle(0.8)
    view = app._ui.layerStackView
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    # Layer, path, métadonnées : la colonne des décalages de temps ne sert pas ici.
    view.setColumnHidden(1, True)
    view.setFixedWidth(430)
    view.setColumnWidth(0, 120)
    view.setColumnWidth(2, path_width)
    view.horizontalHeader().setStretchLastSection(True)
    rows = view.rowCount()
    view.setFixedHeight(view.horizontalHeader().height() + sum(view.rowHeight(r) for r in range(rows)) + 2 * view.frameWidth())
    settle(0.4)
    save(view, name)


def shoot_composition(app, name):
    """L'onglet Composition du prim sélectionné : les layers et les arcs qui le composent, du plus fort au plus faible."""
    app._ui.propertyInspector.setCurrentIndex(3)
    settle(0.8)
    view = app._ui.compositionTreeWidget
    view.expandAll()
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setFixedWidth(430)
    view.setColumnWidth(0, 130)
    view.setColumnWidth(1, 80)
    view.setColumnWidth(2, 150)
    rows = []
    iterator = QtWidgets.QTreeWidgetItemIterator(view)
    while iterator.value():
        rows.append(iterator.value())
        iterator += 1
    fit_height(view, rows[0], rows[-1])
    save(view, name)


def shoot_metadata(app, name, first, last, width=430):
    """L'onglet Meta Data du prim sélectionné, des lignes `first` à `last` (textes de la première colonne)."""
    app._ui.propertyInspector.setCurrentIndex(1)
    settle(0.8)
    view = app._ui.metadataView
    view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    view.setFixedWidth(width)
    view.setColumnWidth(0, 150)
    names = [view.item(row, 0).text() if view.item(row, 0) else "" for row in range(view.rowCount())]
    print("metadata", names)
    top, bottom = names.index(first), names.index(last)
    height = sum(view.rowHeight(row) for row in range(top, bottom + 1))
    view.setFixedHeight(view.horizontalHeader().height() + height + 2 * view.frameWidth())
    settle(0.2)
    view.scrollToItem(view.item(top, 0), QtWidgets.QAbstractItemView.ScrollHint.PositionAtTop)
    settle(0.3)
    save(view, name)


def shoot_purposes(app, name="purpose-display.png"):
    """Le menu Display Purposes, ouvert : les trois purposes que usdview dessine au choix."""
    menu = app._ui.menuDisplay
    menu.popup(app._mainWindow.mapToGlobal(QtCore.QPoint(300, 200)))
    settle(0.8)
    save(menu, name)
    menu.hide()
    settle(0.2)


def shoot_renderer(app, name="hydra-renderer.png"):
    """Le menu Renderer, ouvert : en tête, les render delegates installés ; dessous, les réglages de Hydra."""
    menu = app._ui.menuRender
    menu.popup(app._mainWindow.mapToGlobal(QtCore.QPoint(300, 200)))
    settle(0.8)
    save(menu, name)
    menu.hide()
    settle(0.2)


def shoot_viewport(app, name, camera, width=860):
    """Le viewport, vu par une caméra du stage : l'image que le render delegate courant calcule."""
    stage = app._dataModel.stage
    settings = app._dataModel.viewSettings
    settings.cameraPrim = stage.GetPrimAtPath(camera)
    # Le HUD ne garde que le nom du render delegate, en haut à droite.
    settings.showHUD_Performance = False
    settings.showHUD_Complexity = False
    settle(2.5)
    image = app._stageView.grabFrameBuffer()
    image = image.scaledToWidth(width, QtCore.Qt.SmoothTransformation)
    path = os.path.join(OUT, name)
    image.save(path)
    print("capture", path, image.width(), "x", image.height())


def testUsdviewInputFunction(appController):
    appController._mainWindow.resize(1280, 900)
    settle()
    if LESSON == "stage":
        shoot_prim_tree(appController)
    elif LESSON == "attributes":
        shoot_properties(appController)
    elif LESSON == "paths":
        shoot_prim_path(appController)
    elif LESSON == "schemas":
        shoot_prim_tree(appController, "schemas-types.png")
    elif LESSON == "transforms":
        shoot_transforms(appController)
    elif LESSON == "layer":
        shoot_layer_stack(appController, "layer-layer-stack.png")
    elif LESSON == "sublayers":
        shoot_layer_stack(appController, "sublayers-layer-stack.png")
    elif LESSON == "specifiers":
        # Le menu Show, option Abstract Prims (Classes) : l'arbre montre aussi les classes.
        appController._ui.actionShow_Abstract_Prims.trigger()
        settle()
        shoot_prim_tree(appController, "specifiers-abstract-prims.png")
    elif LESSON == "references":
        shoot_composition(appController, "references-composition.png")
    elif LESSON == "primvars":
        # L'attribut primvars:displayColor de Ground, puis son onglet Meta Data : la ligne interpolation.
        view = appController._ui.propertyView
        view.setCurrentItem(rows_of(view)["primvars:displayColor"])
        settle(0.8)
        shoot_metadata(appController, "primvars-interpolation.png", "[path]", "interpolation")
    elif LESSON == "materials":
        # Les propriétés du shader Surface : son identifiant, ses inputs, sa sortie.
        view = appController._ui.propertyView
        view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setFixedWidth(430)
        view.setColumnWidth(0, 34)
        view.setColumnWidth(1, 190)
        rows = rows_of(view)
        fit_height(view, rows["info:id"], rows["outputs:surface"])
        save(view, "materials-shader.png")
    elif LESSON == "lights":
        # Les propriétés de Fill : ses réglages inputs:, puis sa collection lightLink.
        view = appController._ui.propertyView
        view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setFixedWidth(430)
        view.setColumnWidth(0, 34)
        view.setColumnWidth(1, 238)
        rows = rows_of(view)
        fit_height(view, rows["inputs:color"], rows["inputs:specular"])
        save(view, "lights-inputs.png")
        fit_height(view, rows["collection:lightLink"], rows["collection:lightLink:mode"])
        save(view, "lights-lightlink.png")
    elif LESSON == "hydra":
        shoot_renderer(appController)
        shoot_viewport(appController, "hydra-viewport.png", "/Set/Camera")
    elif LESSON == "render":
        # Les propriétés de Settings (ses relationships, sa résolution), puis celles du RenderVar diffuse.
        view = appController._ui.propertyView
        view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setFixedWidth(430)
        view.setColumnWidth(0, 34)
        view.setColumnWidth(1, 216)
        rows = rows_of(view)
        fit_height(view, rows["aspectRatioConformPolicy"], rows["resolution"])
        save(view, "render-settings.png")
        appController._dataModel.selection.setPrimPath("/Render/Vars/diffuse")
        settle(0.8)
        rows = rows_of(view)
        fit_height(view, rows["dataType"], rows["sourceType"])
        save(view, "render-var.png")
    elif LESSON == "collections":
        # Les propriétés de Set : la collection hero, ses deux relationships et ses attributs.
        view = appController._ui.propertyView
        view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setFixedWidth(430)
        view.setColumnWidth(0, 34)
        view.setColumnWidth(1, 238)
        rows = rows_of(view)
        fit_height(view, rows["collection:hero"], rows["collection:hero:mode"])
        save(view, "collections-properties.png")
    elif LESSON == "pointinstancer":
        # Les propriétés de Rocks : ses tableaux et la relationship prototypes.
        view = appController._ui.propertyView
        view.setHorizontalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setVerticalScrollBarPolicy(QtCore.Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        view.setFixedWidth(430)
        view.setColumnWidth(0, 34)
        view.setColumnWidth(1, 150)
        rows = rows_of(view)
        fit_height(view, rows["invisibleIds"], rows["scales"])
        save(view, "pointinstancer-properties.png")
    elif LESSON == "instances":
        # Le menu Show, option Prototype Prims : l'arbre montre aussi les prototypes, après les prims du plan.
        appController._ui.actionShow_All_Prototype_Prims.trigger()
        settle()
        shoot_prim_tree(appController, "instances-prototypes.png")
    elif LESSON == "purpose":
        shoot_purposes(appController)
    elif LESSON == "kinds":
        shoot_metadata(appController, "kinds-metadata.png", "[path]", "typeName")
    elif LESSON == "livrps":
        shoot_composition(appController, "livrps-composition.png")
    elif LESSON == "specializes":
        shoot_composition(appController, "specializes-composition.png")
    elif LESSON == "inherits":
        shoot_composition(appController, "inherits-composition.png")
    elif LESSON == "variants":
        shoot_metadata(appController, "variants-selection.png", "[path]", "payload")
    elif LESSON == "payloads":
        # Unload sur le prim sélectionné (Tree1) : il reste dans l'arbre, sans type et sans enfant.
        appController.unloadSelectedPrims()
        settle()
        shoot_prim_tree(appController, "payloads-unloaded.png")
    elif LESSON == "session":
        # Make Invisible cache le prim sélectionné (Pole) : usdview écrit cette opinion dans le session layer.
        appController._ui.actionMake_Invisible.trigger()
        settle()
        # L'attribut visibility, puis son onglet Layer Stack : le session layer en haut, sans nom de fichier.
        view = appController._ui.propertyView
        view.setCurrentItem(rows_of(view)["visibility"])
        settle(0.8)
        shoot_layer_stack(appController, "session-layer-stack.png", 170)
    elif LESSON == "animation":
        shoot_animation(appController)
    else:
        raise SystemExit(f"Pas de capture prévue pour la leçon {LESSON}")
