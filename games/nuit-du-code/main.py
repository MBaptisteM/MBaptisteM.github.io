import pyxel



class Tuiles:
    SPAWN_ENNEMI = (7, 24)
    SPAWN_PLATEFORME = (6, 24)
    COFFRE = (1, 20)
    COFFRE_OUVERT = (2, 20)
    DRAPEAU = (3, 21)
    PIECE = (4, 20)
    CLE_ROUGE = (4, 24)
    MUR_ROUGE = (4, 23)
    MUR_ROUGE_P = (3, 23)
    PICS = (1, 24)
    FOND = (0, 0)
    MURS = [(9,28), (10,28), (4,23), (5,21), (9,29), (12,28), (3,28)]
    SOL = [
           (0, 25), (1, 25), (2, 25), (0, 26), (1, 26), (2, 26), (3, 26), (0, 27), (1, 27), (2, 27), (3, 27), (4, 27), (5, 27), (6, 27), (2, 30), (3, 30), (4, 30),
           (9, 26), (10, 26), (11, 26), (12, 26), (9, 27), (10, 27), (11, 27), (12, 27), (13, 27), (14, 27), (15, 27), (11, 30), (12, 30), (13, 30),
           (3, 25), (4, 25), (5, 25), (11,29)
          ]

class Direction:
    GAUCHE="G"
    DROITE="D"

class Sprite:
    HEROS = {
        'marche': {
            Direction.GAUCHE: [(0, 24), (48, 24)],
            Direction.DROITE: [(0, 16), (48, 16)]
        },

        'saut_depart': {
            Direction.GAUCHE: (8, 24),
            Direction.DROITE: (8, 16)
        },

        'saut_moyen': {
            Direction.GAUCHE: (16, 24),
            Direction.DROITE: (16, 16)
        },

        'saut_haut': {
            Direction.GAUCHE: (56, 24),
            Direction.DROITE: (56, 16)
        }
    }

    CHAMPIGNON = {
        Direction.GAUCHE: [(0, 48), (48, 48)],
        Direction.DROITE: [(0, 40), (48, 40)]
    }

    PIECE = [(32, 160), (40, 160), (48, 160), (56, 160)]


murs_rouges = []
liste_pieces = []
liste_plateformes=[]
dico_ennemis={}


def get_tuile(x, y):
    return pyxel.tilemaps[0].pget(x, y)


def collision(x, y):
    x1 = int(x//8)
    y1 = int(y//8)
    x2 = int((x+7)//8)
    y2 = int((y+7)//8)

    for xi in range(x1, x2+1):
        for yi in range(y1, y2+1):
            tuile = get_tuile(xi, yi)
            if tuile in Tuiles.SOL or tuile in Tuiles.MURS:
                return True
    for i in liste_plateformes:
        if (i.x <= x <= i.x + 24 or i.x <= x+8 <= i.x + 24) and y+7 == i.y:
            return True

    return False




def collision_j(x, y):
    x1 = int(x//8)
    y1 = int(y//8)
    x2 = int((x+7)//8)
    y2 = int((y+7)//8)

    for xi in range(x1, x2+1):
        for yi in range(y1, y2+1):
            tuile = get_tuile(xi, yi)

            if tuile == Tuiles.PICS:
                joueur.vivant = False

            elif tuile == Tuiles.CLE_ROUGE:
                pyxel.tilemaps[0].pset(xi, yi, Tuiles.FOND)
                for mur in murs_rouges:
                    pyxel.tilemaps[0].pset(*mur, Tuiles.MUR_ROUGE_P)

            elif tuile == Tuiles.COFFRE:
                pyxel.tilemaps[0].pset(xi, yi, Tuiles.COFFRE_OUVERT)
                joueur.points+=10
                if joueur.vies<2 and joueur.vivant: joueur.vies+=1

            elif tuile == Tuiles.DRAPEAU:
                joueur.gagne = True


def ajouter_contenu():
    for x in range(pyxel.tilemaps[0].width):
        for y in range(pyxel.tilemaps[0].height):
            tuile = get_tuile(x, y)

            if tuile == Tuiles.MUR_ROUGE:
                murs_rouges.append((x, y))

            if tuile == Tuiles.PIECE:
                pyxel.tilemaps[0].pset(x, y, Tuiles.FOND)
                liste_pieces.append(Piece(x*8, y*8))

            if tuile == Tuiles.SPAWN_PLATEFORME:
                pyxel.tilemaps[0].pset(x, y, Tuiles.FOND)
                liste_plateformes.append(Plateforme(x*8, y*8))

            if tuile == Tuiles.SPAWN_ENNEMI:
                pyxel.tilemaps[0].pset(x, y, Tuiles.FOND)
                dico_ennemis[Ennemi1(x*8, y*8)] = True


def deplacer(x, y, dx, dy):

    for _ in range(pyxel.ceil(abs(dx))):
        step = max(-1, min(1, dx))
        if collision(x + step, y) or not (0 <= (x + step) <= 1016):
            break
        x += step
        dx -= step

    for _ in range(pyxel.ceil(abs(dy))):
        step = max(-1, min(1, dy))
        if collision(x, y + step) or not (0 <= (y + step) <= 1016):
            break
        y += step
        dy -= step

    return x, y


class Piece:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def update(self):
        if joueur.x<=self.x<=joueur.x+8 and joueur.y<=self.y<=joueur.y+8:
            joueur.points+=1
            liste_pieces.remove(self)


    def draw(self):
        pyxel.blt(self.x, self.y, 0, *Sprite.PIECE[(pyxel.frame_count // 5) % 4], 8, 8, 5)




class Joueur:
    def __init__(self):
        self.vitesse=2

        self.x=0
        self.y=64

        self.dx=self.x
        self.dy=self.y

        self.saute=-4
        self.peut_sauter=True

        self.vies=2

        self.vivant=True

        self.direction=Direction.DROITE

        self.points=0

        self.gagne=False

        self.couleur=10

    def update(self):
        self.dx = 0
        self.dy = 0

        if pyxel.btn(pyxel.KEY_Q):
            self.dx = -1 * self.vitesse
            self.direction = Direction.GAUCHE

        if pyxel.btn(pyxel.KEY_D):
            self.dx = 1 * self.vitesse
            self.direction = Direction.DROITE

        if pyxel.btn(pyxel.KEY_SPACE) and self.peut_sauter and collision(self.x,self.y+1):
            self.saute = 5
            self.peut_sauter=False


        if self.saute>0:
            self.dy=-self.saute*2+1
        elif self.saute<=-3 and not self.peut_sauter:
            self.dy=2*(-self.saute-2)
        elif self.saute<=-3:
            self.dy=3

        if self.saute>-4:
            self.saute-=1

        if collision(self.x,self.y+1) and self.saute<0:
            self.peut_sauter=True

        self.x, self.y = deplacer(self.x, self.y, self.dx, self.dy)

        collision_j(self.x, self.y)

    def draw(self):
        if self.peut_sauter:
            sprite = Sprite.HEROS['marche'][self.direction][((pyxel.frame_count // 5) % 2) if abs(self.dx) else 0]
        elif self.saute < -9:
            sprite = Sprite.HEROS['marche'][self.direction][1]
        elif self.saute < -4:
            sprite = Sprite.HEROS['saut_haut'][self.direction]
        elif self.saute < 0:
            sprite = Sprite.HEROS['saut_haut'][self.direction]
        elif self.saute < 4:
            sprite = Sprite.HEROS['saut_moyen'][self.direction]
        elif self.saute < 5:
            sprite = Sprite.HEROS['saut_depart'][self.direction]

        pyxel.blt(self.x, self.y, 0, *sprite, 8, 8, 5)





class Ennemi1:
    def __init__(self,x,y):
        self.vitesse=1

        self.x=x
        self.y=y

        self.dy=0
        self.dx=0

        self.direction=self.direction=Direction.GAUCHE if pyxel.rndi(0,1) else Direction.DROITE

    def update(self):
        if self.direction==Direction.GAUCHE and (collision(self.x-1, self.y) or not collision(self.x-9, self.y+9)):
            self.direction=Direction.DROITE

        if self.direction==Direction.DROITE and (collision(self.x+1, self.y) or not collision(self.x+9, self.y+9)):
            self.direction=Direction.GAUCHE


        if self.direction==Direction.GAUCHE:
            self.dx=-1
        if self.direction==Direction.DROITE:
            self.dx=1

        self.x, self.y = deplacer(self.x, self.y, self.dx, self.dy)

        if joueur.x<=self.x<=joueur.x+8 and joueur.y<=self.y<=joueur.y+8:
            joueur.vies-=1
            dico_ennemis[self]=False
            if joueur.vies<=0:
                joueur.vivant=False

    def draw(self):
        if dico_ennemis[self]:
            pyxel.blt(self.x, self.y, 0, *Sprite.CHAMPIGNON[self.direction][(pyxel.frame_count // 5) % 2], 8, 8, 5)




class Plateforme:
    def __init__(self,x,y,direction=Direction.DROITE):
        self.vitesse=1

        self.x=x
        self.y=y

        self.dy=0
        self.dx=0

        self.direction=direction

    def update(self):
        if self.direction==Direction.GAUCHE and collision(self.x-1, self.y):
            self.direction=Direction.DROITE

        if self.direction==Direction.DROITE and collision(self.x+17, self.y):
            self.direction=Direction.GAUCHE

        self.dx = 1 if self.direction==Direction.DROITE else -1

        self.x, self.y = deplacer(self.x, self.y, self.dx, self.dy)



    def draw(self):
        pyxel.blt(self.x,self.y,0,24,200,24,8,5)



class Jeu:
    def __init__(self):
        pyxel.init(128, 128, title="Nuit du Code", quit_key=pyxel.KEY_ESCAPE)
        pyxel.load('4.pyxres')

        global joueur
        joueur=Joueur()
        ajouter_contenu()

        pyxel.run(self.update, self.draw)


    def update(self):
        joueur.update()

        for ennemi in dico_ennemis.keys():
            if dico_ennemis[ennemi]:
                ennemi.update()

        for plateforme in liste_plateformes:
                plateforme.update()

        for piece in liste_pieces:
            piece.update()


    def draw(self):
        pyxel.cls(0)

        if joueur.gagne:
            if pyxel.frame_count%5==0:
                joueur.couleur=pyxel.rndi(0,15)
            pyxel.camera(0, 0)
            pyxel.text(43,50,"BRAVO, FIN",11)
            pyxel.text(43,70,f"POINTS : {joueur.points}",3)
            pyxel.circb(63,62,30,joueur.couleur)

        elif joueur.vivant:
            pyxel.camera()

            cX = joueur.x - 60
            if cX < 0:
                cX = 0
            elif cX + 128 > 1024:
                cX = 1024

            pyxel.bltm(0, 0, 1, cX, 0, 128, 128)
            pyxel.bltm(0, 0, 0, cX, 0, 128, 128,5)
            pyxel.camera(cX, 0)

            for ennemi in dico_ennemis.keys():
                if dico_ennemis[ennemi]:
                    ennemi.draw()

            for plateforme in liste_plateformes:
                plateforme.draw()

            for piece in liste_pieces:
                piece.draw()

            joueur.draw()


            for i in range(2):
                if joueur.vies>=i+1:
                    pyxel.blt(2+cX+9*i,10,0,48,168,8,8,5)
                else:
                    pyxel.blt(2+cX+9*i,10,0,56,168,8,8,5)

            pyxel.text(2+cX,2,f"POINTS : {joueur.points}",0)



        else:
            pyxel.camera(0, 0)
            pyxel.text(45,55,"GAME OVER",7)
            pyxel.text(43,65,f"POINTS : {joueur.points}",7)


Jeu()