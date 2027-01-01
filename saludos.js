/* Frases del saludo del inicio de SofaClub360 (las usa saludo360.js). Solo llevan, como mucho, un enlace discreto.
   Enlaces posibles: #descubrir, #novedades, #premios, #noche y #ranking. */
window.SALUDOS360 = {
  frases: [
    { cuando: { franja: ['madrugada'] }, e: '🦉', t: '¿Un capítulo más?', s: 'Eso dijimos hace tres. Márcalos antes de que se te olvide por dónde vas.' },
    { cuando: { franja: ['madrugada'] }, e: '😴', t: 'El sofá también duerme', s: 'Mañana sigue ahí, con tu cojín en su sitio.' },
    { cuando: { franja: ['manana'] }, e: '☕', t: '¿Qué tal anoche?', s: 'Si acabaste algo, ponle nota mientras lo tienes fresco.' },
    { cuando: { franja: ['manana'] }, e: '🗣️', t: '¿Te han recomendado algo?', s: 'Apúntalo ahora, con quién te lo dijo, y esta noche ya tienes plan.' },
    { cuando: { franja: ['mediodia'] }, e: '🍿', t: 'Ve pensando en la noche', s: 'Di quién estará en el sofá y te propongo algo.', l: { txt: '¿Qué vemos?', href: '#noche' } },
    { cuando: { franja: ['mediodia'] }, e: '🛋️', t: 'Peli de sobremesa', s: 'La siesta es opcional. La manta, no.', l: { txt: 'Elegir una', href: '#noche' } },
    { cuando: { franja: ['tarde'] }, e: '🎬', t: '¿Algo nuevo para hoy?', s: 'Mira lo que se parece a lo que más te ha gustado.', l: { txt: 'Propuestas para ti', href: '#descubrir' } },
    { cuando: { franja: ['tarde'] }, e: '📺', t: 'Queda poco para el sofá', s: '¿Seguís la serie o toca peli?', l: { txt: '¿Qué vemos?', href: '#noche' } },
    { cuando: { franja: ['noche'] }, e: '🌙', t: 'Hora del sofá', s: 'Menos buscar y más ver.', l: { txt: '¿Qué vemos esta noche?', href: '#noche' } },
    { cuando: { franja: ['noche'] }, e: '⭐', t: 'Al acabar, una nota', s: 'Con cada estrella acierto más en lo siguiente.' },
    { cuando: { dias: [5], franja: ['tarde', 'noche'] }, e: '🎉', t: '¡Viernes de peli!', s: 'Mira qué hay de nuevo en cines y plataformas.', l: { txt: 'Ver novedades', href: '#novedades' } },
    { cuando: { dias: [6], franja: ['mediodia', 'tarde', 'noche'] }, e: '🍕', t: 'Sábado, pizza y sofá', s: 'El plan ya está. Falta elegir la película.', l: { txt: 'Elegir una', href: '#noche' } },
    { cuando: { dias: [0], franja: ['tarde', 'noche'] }, e: '🧦', t: 'Domingo de manta', s: 'Buen día para empezar una serie. O para acabarla.', l: { txt: 'Propuestas para ti', href: '#descubrir' } },
    { cuando: { desde: '01-01', hasta: '01-06' }, e: '✨', t: 'Año nuevo, lista nueva', s: '¿Cuántas pelis caerán este año? Empieza a contarlas.', l: { txt: 'Ver novedades', href: '#novedades' } },
    { cuando: { desde: '01-15', hasta: '03-20' }, e: '🏆', t: 'Temporada de premios', s: 'Goya, Óscar… Ponte al día con las que ya han ganado.', l: { txt: 'Ver las premiadas', href: '#premios' } },
    { cuando: { desde: '02-12', hasta: '02-14' }, e: '💛', t: 'Plan de dos', s: 'Una peli, un sofá y el móvil en silencio.', l: { txt: 'Elegir juntos', href: '#noche' } },
    { cuando: { desde: '04-20', hasta: '04-24' }, e: '📖', t: 'Del libro a la pantalla', s: '¿Era mejor el libro? Apunta la adaptación y decididlo.' },
    { cuando: { desde: '06-24', hasta: '09-05' }, e: '🌅', t: 'Noches de verano', s: 'Ventana abierta, ventilador y una serie corta.', l: { txt: 'Propuestas para ti', href: '#descubrir' } },
    { cuando: { desde: '09-06', hasta: '09-25' }, e: '🍂', t: 'Vuelven las series', s: 'Con el otoño llegan temporadas nuevas. ¿Ha vuelto la tuya?', l: { txt: 'Ver novedades', href: '#novedades' } },
    { cuando: { desde: '10-24', hasta: '11-01' }, e: '🎃', t: 'Noches de miedo', s: '¿Quién se tapa primero los ojos con el cojín?', l: { txt: '¿Qué vemos?', href: '#noche' } },
    { cuando: { desde: '12-06', hasta: '12-23' }, e: '🎄', t: 'Huele a peli navideña', s: 'Sí, esa otra vez. Apúntala y que nadie se queje.' },
    { cuando: { desde: '12-24', hasta: '12-26' }, e: '🎁', t: 'Toda la familia en el sofá', s: 'Invita a la lista a quien esté en casa y elegid entre todos.', l: { txt: 'Elegir una', href: '#noche' } },
    { cuando: { desde: '12-27', hasta: '12-31' }, e: '🏅', t: '¿Tu mejor peli del año?', s: 'Mira tu ranking y mándaselo a quien lo discute todo.', l: { txt: 'Mi ranking', href: '#ranking' } }
  ]
};
