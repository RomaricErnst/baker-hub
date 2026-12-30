// Approved bilingual step guidance, materialized from prototype review.
// Round 84 (owner, 20 Dec 2026): repeats removed; the starter's "past its peak" answer reads the starter's signs, not fixed
// hours (The Perfect Loaf, sourdough starter maintenance; King Arthur Baking, ripe sourdough starter); the fridge-planning
// questions live on How it works; the weight answer is built from the piece weight in BakeGuide (D2).
/** Optional tags keep a question out of bakes it does not apply to:
 * `only` — bread or pizza; `ovens` — oven types that have the equipment the
 * answer talks about (stone, steel, peel, dome); `round` — round-pizza handling
 * (balls, peel), not shown for pizzas that bake in their pan; `fridge` — only
 * when the plan has a cold stage. `pan` replaces the answer for pizzas that bake
 * in their pan (pan / Detroit, Roman teglia). `except` lists styles the
 * question does not fit (a fougasse is eaten warm: no "let it cool first").
 */
export interface FaqEntry { q: {en:string;fr:string}; a: {en:string;fr:string}; only?: 'bread' | 'pizza'; ovens?: readonly string[]; round?: boolean; fridge?: boolean; pan?: {en:string;fr:string}; except?: readonly string[];
  /** Round 84: shown only for pizzas baked in their pan (their own answer; the round pizza's instruction says it). */
  panOnly?: boolean; }
export const GUIDE_FAQ: Record<string,FaqEntry[]> = {
  "poolish": [
    {
      "q": {
        "en": "My poolish collapsed — is it ruined?",
        "fr": "Mon poolish est retombé — est-il fichu ?"
      },
      "a": {
        "en": "No. A recently collapsed poolish still works — flavour is fine, you just lose a little rising power. Use it now rather than waiting longer. If it collapsed many hours ago and smells sharply alcoholic, reduce the fermentation of the final dough slightly.",
        "fr": "Non. Un poolish qui vient de retomber fonctionne encore — la saveur est là, il perd juste un peu de force. Utilisez-le maintenant plutôt que d’attendre. S’il est retombé depuis des heures et sent fort l’alcool, raccourcissez légèrement la fermentation de la pâte finale."
      }
    },
    {
      "q": {
        "en": "It looks flat with no bubbles — what now?",
        "fr": "Il est plat, sans bulles — que faire ?"
      },
      "a": {
        "en": "It needs more time or more warmth. Move it somewhere warmer (25–27°C is ideal) and check every 30 min. If your yeast was old, a flat poolish after 12h+ means start a fresh one with new yeast.",
        "fr": "Il lui faut plus de temps ou de chaleur. Placez-le dans un endroit plus chaud (25–27 °C idéalement) et vérifiez toutes les 30 min. Si votre levure était vieille, un poolish plat après 12h+ signifie qu’il faut en relancer un avec de la levure neuve."
      }
    },
    {
      "q": {
        "en": "Can I hold a ready poolish in the fridge?",
        "fr": "Puis-je garder un poolish prêt au frigo ?"
      },
      "a": {
        "en": "Refrigeration slows a ripe poolish. Check its condition before use and use its actual temperature in the main-mix water plan; warming it first is not always needed.",
        "fr": "Le froid ralentit un poolish mûr. Vérifiez son état et utilisez sa température réelle pour préparer l’eau du pétrissage ; le réchauffer n’est pas toujours nécessaire."
      }
    },
    {
      "q": {
        "en": "How do I know it's exactly at its peak?",
        "fr": "Comment savoir qu’il est pile à son pic ?"
      },
      "a": {
        "en": "Domed surface, bubbles all through the mass, and the first faint wrinkles at the centre. The smell says it too: nutty and yogurt-like at peak, sharply alcoholic past it.",
        "fr": "Surface bombée, bulles dans toute la masse, et les premières rides discrètes au centre. L’odeur le dit aussi : noisette et yaourt au pic, franchement alcoolisée au-delà."
      }
    },
    {
      "q": {
        "en": "Can I use cold water to slow it down?",
        "fr": "Puis-je utiliser de l’eau froide pour le ralentir ?"
      },
      "a": {
        "en": "Cooler water can delay the rise. The effect depends on the starting temperature and how quickly the mixture warms; follow signs of ripeness.",
        "fr": "Une eau plus fraîche peut retarder la montée. L’effet dépend des températures et du réchauffement du mélange ; surveillez les signes de maturité."
      }
    }
  ],
  "biga": [
    {
      "q": {
        "en": "My biga looks dry and shaggy — is that right?",
        "fr": "Ma biga semble sèche et grumeleuse — est-ce normal ?"
      },
      "a": {
        "en": "Yes. At 45% hydration, keep rough lumps. Moisten all the flour without kneading the biga smooth.",
        "fr": "Oui. À 45% d’hydratation, gardez des morceaux grossiers. Humidifiez toute la farine sans pétrir la biga jusqu’à la lisser."
      }
    },
    {
      "q": {
        "en": "Only 24h instead of 48h — will it still work?",
        "fr": "Seulement 24h au lieu de 48h — ça marche quand même ?"
      },
      "a": {
        "en": "Change the bake time in your plan to recalculate the yeast dose. Check the biga’s readiness before mixing; elapsed time alone is not enough.",
        "fr": "Modifiez l’heure de cuisson dans le planning pour recalculer la levure. Vérifiez la maturité de la biga avant de mélanger ; la durée seule ne suffit pas."
      }
    },
    {
      "q": {
        "en": "How do I know it is ready?",
        "fr": "Comment savoir si elle est prête ?"
      },
      "a": {
        "en": "Break a piece open: you want visible bubbles inside, a slightly domed mass, and a sweet-alcoholic smell. Dense with no bubbles = give it more time somewhere slightly warmer.",
        "fr": "Cassez un morceau : il faut des bulles visibles à l’intérieur, une masse légèrement bombée et une odeur douce-alcoolisée. Dense et sans bulles = laissez-lui plus de temps, un peu plus au chaud."
      }
    },
    {
      "q": {
        "en": "There are chunks of biga in my final dough",
        "fr": "Il reste des morceaux de biga dans ma pâte finale"
      },
      "a": {
        "en": "Break the biga into small pieces and incorporate it fully during mixing, using the water already allocated to the final dough. Do not rely on fermentation to remove unmixed lumps or add extra water without updating the recipe.",
        "fr": "Divisez la biga en petits morceaux et incorporez-la complètement au pétrissage, avec l’eau déjà prévue pour la pâte finale. Ne comptez pas sur la fermentation pour éliminer les morceaux non incorporés et n’ajoutez pas d’eau sans revoir la recette."
      }
    },
    {
      "q": {
        "en": "My biga smells like alcohol",
        "fr": "Ma biga sent l’alcool"
      },
      "a": {
        "en": "A mild alcoholic smell can occur. A sharp solvent smell suggests excessive fermentation; review the duration and temperature before your next batch.",
        "fr": "Une légère odeur alcoolisée peut apparaître. Une odeur piquante de dissolvant suggère une fermentation excessive ; revoyez la durée et la température pour la prochaine fournée."
      }
    }
  ],
  "starter": [
    {
      "q": {
        "en": "My starter passed its peak — can I still use it?",
        "fr": "Mon levain a dépassé son pic — puis-je l’utiliser ?"
      },
      "a": {
        "en": "If it has only just begun to fall, you can still use it. If it has fallen well back, feed it again and mix at its next peak.",
        "fr": "S’il commence tout juste à redescendre, vous pouvez encore l’utiliser. S’il est bien retombé, rafraîchissez-le et pétrissez au pic suivant."
      }
    },
    {
      "q": {
        "en": "I missed the feed time — what now?",
        "fr": "J’ai raté l’heure du rafraîchi — que faire ?"
      },
      "a": {
        "en": "Feed it now and tick it: the plan moves the mix if the starter needs the time. If the dough window gets too tight, push the bake time back rather than mixing with a weak starter.",
        "fr": "Rafraîchissez-le maintenant et cochez-le : le planning décale le pétrissage si le levain en a besoin. Si la fenêtre devient trop courte, repoussez la cuisson plutôt que de pétrir avec un levain faible."
      }
    },
    {
      "q": {
        "en": "Is the float test reliable?",
        "fr": "Le test de flottaison est-il fiable ?"
      },
      "a": {
        "en": "Indicative, not definitive. A mature starter that was stirred or is past peak can sink and still leaven perfectly. Volume rise and a domed, bubbled surface are better witnesses.",
        "fr": "Indicatif, pas définitif. Un levain mûr qui a été remué ou a dépassé son pic peut couler et lever parfaitement. La montée en volume et une surface bombée et bullée sont de meilleurs témoins."
      }
    },
    {
      "q": {
        "en": "My starter is slow after the fridge. What now?",
        "fr": "Mon levain est lent en sortant du frigo. Que faire ?"
      },
      "a": {
        "en": "Feed it once or twice at room temperature before you bake with it. It is back to strength when it doubles within 6 to 8 hours of a feed.",
        "fr": "Rafraîchissez-le une ou deux fois à température ambiante avant de l’utiliser. Il a retrouvé sa force quand il double en 6 à 8 heures après un rafraîchi."
      }
    }
  ],
  "mix": [
    {
      "q": {
        "en": "My dough is too sticky — should I add flour?",
        "fr": "Ma pâte colle trop — faut-il ajouter de la farine ?"
      },
      "a": {
        "en": "Try lightly damp hands and a scraper, then a covered rest. Avoid adding large amounts of flour or water: either changes the recipe.",
        "fr": "Essayez des mains légèrement humides, une corne et un repos couvert. Évitez d’ajouter beaucoup de farine ou d’eau : les deux modifient la recette."
      }
    },
    {
      "q": {
        "en": "It fails the windowpane test — keep kneading?",
        "fr": "Le test de la membrane échoue — continuer à pétrir ?"
      },
      "a": {
        "en": "Rest covered, then reassess. Dough development depends on the flour and style; not every dough forms a thin, transparent membrane.",
        "fr": "Laissez reposer à couvert, puis réévaluez. Le développement dépend de la farine et du style ; toutes les pâtes ne forment pas une membrane fine et transparente."
      }
    },
    {
      "q": {
        "en": "My dough feels too warm after mixing",
        "fr": "Ma pâte est trop chaude après pétrissage"
      },
      "a": {
        "en": "If it feels warm to the touch, cover it and rest it somewhere cooler. A warm dough rises faster than planned, so check it earlier.",
        "fr": "Si elle est tiède au toucher, couvrez-la et laissez-la reposer dans un endroit plus frais. Une pâte chaude lève plus vite que prévu : vérifiez-la plus tôt."
      }
    }
  ],
  "bulk": [
    {
      "q": {
        "en": "How much should it rise during bulk?",
        "fr": "De combien doit-elle lever pendant le pointage ?"
      },
      "a": {
        "en": "Go by the signs given before shaping, not automatically by a doubling. Mark the starting level in a straight-sided container and judge volume, bubbles and dough strength together.",
        "fr": "Fiez-vous aux signes indiqués avant le façonnage, pas systématiquement à un doublement. Marquez le niveau initial dans un récipient à bords droits et jugez ensemble le volume, les bulles et la tenue de la pâte."
      }
    },
    {
      "q": {
        "en": "I have to leave before bulk is done",
        "fr": "Je dois partir avant la fin du pointage"
      },
      "a": {
        "en": "Cover and refrigerate the dough if you need to slow it down. Fermentation continues while the dough cools and depends on its temperature; refrigeration does not pause the clock. On return, check its rise and condition, then reassess the remaining schedule.",
        "fr": "Couvrez et réfrigérez la pâte pour ralentir sa fermentation. Elle continue de fermenter pendant son refroidissement, selon sa température ; le froid ne met pas le planning en pause. Au retour, vérifiez sa levée et son état, puis réévaluez le temps restant."
      }
    }
  ],
  "cold": [
    {
      "q": {
        "en": "A skin formed on the dough in the fridge",
        "fr": "Une croûte s’est formée sur la pâte au frigo"
      },
      "a": {
        "en": "A light skin folds back in during shaping. A thick, dry layer is better trimmed off. Next time: tighter cover or a film of oil on the surface.",
        "fr": "Une fine pellicule se réincorpore au façonnage. Une couche épaisse et sèche se retire plutôt. La prochaine fois : couverture plus hermétique ou un voile d’huile en surface."
      }
    }
  ],
  "divide": [
    {
      "round": true,
      "q": {
        "en": "My balls will not hold their shape",
        "fr": "Mes pâtons ne tiennent pas leur forme"
      },
      "a": {
        "en": "The surface needs more tension: drag each ball toward you on an unfloured patch of bench to tighten the skin, and pinch the seam closed underneath. If the dough resists, rest 10 min and re-ball.",
        "fr": "La surface manque de tension : faites glisser chaque pâton vers vous sur un plan non fariné pour tendre la peau, et pincez la soudure dessous. Si la pâte résiste, laissez 10 min et refaçonnez."
      }
    },
    {
      "q": {
        "en": "The pieces are not equal weight — does it matter?",
        "fr": "Les pâtons ne font pas le même poids — grave ?"
      },
      "a": {
        "en": "Aim for pieces within about 4 % of their target weight. Bigger gaps mean uneven bake times: take a little dough from the heavy ones and press it into the seam of the light ones.",
        "fr": "Visez des pâtons à environ 4 % de leur poids cible. Au-delà, la cuisson devient inégale : prélevez un peu des gros et soudez-le sous les petits."
      }
    },
    {
      "round": true,
      "q": {
        "en": "The surface tears when I shape the balls",
        "fr": "La surface se déchire quand je boule"
      },
      "a": {
        "en": "You are tightening past what the gluten allows right now. Let the pieces relax 10 minutes and reshape with a lighter hand — tension should build, not tear.",
        "fr": "Vous serrez au-delà de ce que le gluten permet à cet instant. Laissez détendre 10 minutes et refaçonnez d’une main plus légère — la tension doit se construire, pas déchirer."
      }
    }
  ],
  "proof": [
    {
      "only": "pizza",
      "q": {
        "en": "Poke test says over-proofed — can I save it?",
        "fr": "Le test du doigt dit sur-levée — récupérable ?"
      },
      "a": {
        "en": "Handle gently, stretch a little thinner and bake: expect less puffing.",
        "fr": "Manipulez doucement, étalez un peu plus fin et cuisez : elle gonflera moins."
      },
      "pan": {
        "en": "Leave it in its pan, top it lightly and bake now — expect a flatter, denser crumb.",
        "fr": "Laissez-la dans son moule, garnissez légèrement et cuisez sans attendre ; la mie sera plus plate et plus dense."
      }
    },
    {
      "only": "bread",
      "q": {
        "en": "Poke test says over-proofed — can I save it?",
        "fr": "Le test du doigt dit sur-levée — récupérable ?"
      },
      "a": {
        "en": "Bake it at once if the oven is hot. If not, reshape gently, proof 20–30 min, then bake; expect a denser crumb.",
        "fr": "Enfournez aussitôt si le four est chaud. Sinon, refaçonnez délicatement, laissez 20–30 min, puis cuisez ; la mie sera plus dense."
      }
    },
    {
      "only": "pizza",
      "fridge": true,
      "q": {
        "en": "Dough is still cold from the fridge — bake anyway?",
        "fr": "La pâte est encore froide du frigo — cuire quand même ?"
      },
      "a": {
        "en": "Check that it stretches without forcing or tearing, and follow the planned warm-up; temperature alone does not establish readiness.",
        "fr": "Vérifiez qu’elle s’étire sans forcer ni se déchirer et suivez le réchauffage prévu ; la température seule ne suffit pas à juger la maturité."
      },
      "pan": {
        "en": "Let it finish rising in its pan until puffy, as planned; a pan pizza baked cold rises less in the oven and has a denser crumb.",
        "fr": "Laissez-la finir de lever dans son moule jusqu’à ce qu’elle soit bien gonflée, comme prévu ; cuite froide, une pizza en moule gonfle moins au four et sa mie est plus dense."
      }
    },
    {
      "only": "bread",
      "fridge": true,
      "q": {
        "en": "Dough is still cold from the fridge — bake anyway?",
        "fr": "La pâte est encore froide du frigo — cuire quand même ?"
      },
      "a": {
        "en": "Bread may be baked cold if the recipe calls for it and proofing is complete; temperature alone does not establish readiness.",
        "fr": "Le pain peut être cuit froid si la recette le prévoit et si l’apprêt est terminé ; la température seule ne suffit pas à juger la maturité."
      }
    },
    {
      "round": true,
      "q": {
        "en": "My balls flattened and spread",
        "fr": "Mes pâtons se sont aplatis et étalés"
      },
      "a": {
        "en": "Warmth or time went a little far. They still bake well — handle gently and stretch from the edge. A cooler spot or shorter proof next time restores the dome.",
        "fr": "Chaleur ou durée ont un peu dépassé. Ils cuisent encore très bien — manipulez doucement et étirez depuis le bord. Un endroit plus frais ou une pousse plus courte la prochaine fois redonnera le dôme."
      }
    }
  ],
  "preheat": [
    {
      "only": "pizza",
      "ovens": [
        "pizza_oven",
        "home_oven_steel",
        "electric_pizza"
      ],
      "q": {
        "en": "Is a shorter preheat really a problem?",
        "fr": "Un préchauffage plus court, vraiment un problème ?"
      },
      "a": {
        "en": "Yes, for steel/stone: the surface needs the full time to store heat even if the air reaches temperature quickly. A cool surface = pale, dense base.",
        "fr": "Oui, pour l’acier/la pierre : la surface a besoin de tout ce temps pour emmagasiner la chaleur, même si l’air est vite chaud. Surface tiède = base pâle et dense."
      }
    },
    {
      "q": {
        "en": "My oven does not reach the target temperature",
        "fr": "Mon four n’atteint pas la température cible"
      },
      "a": {
        "en": "Bake anyway at max — just expect a longer bake and check the base colour before pulling. For pizza in a home oven, move the rack closer to the top element for better top colour.",
        "fr": "Cuisez quand même à fond — comptez juste plus long et vérifiez la couleur du dessous avant de sortir. Pour une pizza au four de cuisine, rapprochez la grille de la résistance du haut pour mieux colorer le dessus."
      },
      "pan": {
        "en": "Bake anyway at max — just expect a longer bake and lift a corner to check the base before pulling. Keep the pan on the lowest rack; if the top stays pale, finish 1–2 minutes under the grill.",
        "fr": "Cuisez quand même à fond — comptez juste plus long et soulevez un coin pour vérifier le dessous avant de sortir. Gardez le moule sur la grille du bas ; si le dessus reste pâle, finissez 1 à 2 minutes sous le gril."
      }
    },
    {
      "only": "pizza",
      "ovens": [
        "pizza_oven",
        "home_oven_steel"
      ],
      "q": {
        "en": "How do I know the stone is truly hot?",
        "fr": "Comment savoir si la pierre est vraiment chaude ?"
      },
      "a": {
        "en": "Trust time, not the oven beep — the thermostat reads air, the stone lags 45–60 minutes behind it. An inexpensive infrared thermometer removes all doubt.",
        "fr": "Fiez-vous au temps, pas au bip du four — le thermostat lit l’air, la pierre a 45–60 minutes de retard sur lui. Un thermomètre infrarouge bon marché lève tout doute."
      }
    }
  ],
  "bake": [
    {
      "q": {
        "en": "The base is done but the top is pale",
        "fr": "Le dessous est cuit mais le dessus est pâle"
      },
      "a": {
        "en": "Finish under the broiler/grill for 60–90 seconds, watching constantly. Next time, move the rack (and steel/stone) higher so the top element does more work.",
        "fr": "Terminez sous le gril 60–90 secondes en surveillant constamment. La prochaine fois, montez la grille (et l’acier/la pierre) pour que la résistance du haut travaille plus."
      },
      "pan": {
        "en": "Finish under the broiler/grill for 1–2 minutes, watching constantly. A pan pizza bakes on the lowest rack for its base: move it up only for this last browning.",
        "fr": "Terminez sous le gril 1 à 2 minutes en surveillant constamment. Une pizza en moule cuit en bas du four pour son dessous : montez-la seulement pour cette dernière coloration."
      },
      "panOnly": true
    },
    {
      "only": "pizza",
      "ovens": [
        "pizza_oven",
        "home_oven_steel",
        "electric_pizza"
      ],
      "round": true,
      "q": {
        "en": "The pizza stuck to the peel",
        "fr": "La pizza a collé à la pelle"
      },
      "a": {
        "en": "Work faster and flour the peel more — top the pizza ON the peel and give it a small shake test before opening the oven. If it sticks mid-launch, slide it onto baking paper (only paper rated for this heat), launch, and pull the paper out after a minute.",
        "fr": "Travaillez plus vite et farinez mieux la pelle — garnissez la pizza SUR la pelle et faites un petit test de glisse avant d’ouvrir le four. Si ça colle au lancement, glissez-la sur du papier cuisson (seulement s’il supporte cette chaleur), enfournez, et retirez le papier après une minute."
      }
    },
    {
      "only": "pizza",
      "ovens": [
        "pizza_oven",
        "home_oven_steel",
        "electric_pizza"
      ],
      "q": {
        "en": "Why is my first pizza always the worst?",
        "fr": "Pourquoi ma première pizza est-elle toujours la moins réussie ?"
      },
      "a": {
        "en": "The open door and the cold dough both tax the stone. Give it 4–5 minutes between pizzas to recover, and let the first one be the sacrifice that tunes your timing.",
        "fr": "La porte ouverte et la pâte froide taxent toutes deux la pierre. Laissez-lui 4–5 minutes entre les pizzas pour récupérer, et laissez la première régler votre chronométrage."
      }
    },
    {
      "only": "pizza",
      "ovens": [
        "pizza_oven",
        "home_oven_steel",
        "electric_pizza"
      ],
      "q": {
        "en": "The base chars before the top colours",
        "fr": "La base noircit avant que le dessus colore"
      },
      "a": {
        "en": "Floor running hotter than the air: turn more often, raise the pizza on a screen or higher rack, and finish under the dome or broiler for the top.",
        "fr": "La sole est plus chaude que l’air : tournez plus souvent, surélevez la pizza (grille ou écran) et finissez sous la voûte ou le gril pour le dessus."
      }
    }
  ],
  "fold": [
    {
      "q": {
        "en": "How far should I stretch?",
        "fr": "Jusqu’où étirer ?"
      },
      "a": {
        "en": "Lift gently until you feel resistance, then fold over. Stop before the dough tears.",
        "fr": "Soulevez doucement jusqu’à sentir une résistance, puis repliez. Arrêtez avant de déchirer."
      }
    },
    {
      "q": {
        "en": "It keeps tearing—what next?",
        "fr": "La pâte se déchire : que faire ?"
      },
      "a": {
        "en": "Cover and let it relax before trying again. Use gentler folds; do not force another set.",
        "fr": "Couvrez et laissez détendre avant de réessayer. Rabattez plus doucement, sans forcer."
      }
    }
  ],
  "cool": [
    {
      "except": [
        "fougasse"
      ],
      "q": {
        "en": "Can I slice it now?",
        "fr": "Puis-je déjà trancher ?"
      },
      "a": {
        "en": "Not yet: the crumb finishes setting as steam escapes; sliced hot, it stays gummy.",
        "fr": "Pas encore : la mie se structure pendant que la vapeur s’échappe ; tranchée chaude, elle reste gommeuse."
      }
    },
    {
      "q": {
        "en": "Should I cover it?",
        "fr": "Faut-il le couvrir ?"
      },
      "a": {
        "en": "Leave it uncovered while cooling so steam can escape. Store it once cool.",
        "fr": "Laissez-le découvert pendant le refroidissement pour évacuer la vapeur. Rangez-le une fois refroidi."
      }
    }
  ]
};
