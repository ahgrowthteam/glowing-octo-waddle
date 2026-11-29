// Pure-TypeScript deterministic English tokenizer, 2-pass POS tagger, clause/phrase AST builder,
// and non-overlapping Reed-Kellogg SVG geometry engine. Zero external APIs or dependencies.

export const MAX_SENTENCE_CHARS = 320;
export const MAX_TOKENS = 48;

export type PosTag =
    | 'DT'
    | 'PRP'
    | 'PRP$'
    | 'NN'
    | 'NNS'
    | 'NNP'
    | 'POS'
    | 'JJ'
    | 'JJR'
    | 'JJS'
    | 'RB'
    | 'RBR'
    | 'RBS'
    | 'VB'
    | 'VBD'
    | 'VBP'
    | 'VBZ'
    | 'VBG'
    | 'VBN'
    | 'MD'
    | 'IN'
    | 'TO'
    | 'CC'
    | 'SCONJ'
    | 'WDT'
    | 'WP'
    | 'WRB'
    | 'CD'
    | 'EX'
    | 'UH'
    | 'RP';

export type GrammarRole =
    | 'subject'
    | 'verb'
    | 'auxiliary'
    | 'direct-object'
    | 'indirect-object'
    | 'predicate-nominative'
    | 'predicate-adjective'
    | 'objective-complement'
    | 'adjective'
    | 'determiner'
    | 'adverb'
    | 'adverb-of-modifier'
    | 'preposition'
    | 'object-of-preposition'
    | 'conjunction'
    | 'subordinating-conjunction'
    | 'expletive'
    | 'interjection';

export interface DiagramToken {
    id: string;
    index: number;
    text: string;
    pos: PosTag;
    posLabel: string;
    role: GrammarRole;
    roleLabel: string;
    modifiesId?: string;
    explanation: string;
    isImplied?: boolean;
}

export interface ModifierNode {
    id: string;
    token: DiagramToken;
    subModifiers: ModifierNode[];
}

export interface PrepPhraseNode {
    id: string;
    preposition: DiagramToken;
    object: NounPhraseBranch | CompoundNounPhrase;
    attachesToId: string;
}

export interface NounPhraseBranch {
    kind: 'np';
    id: string;
    head: DiagramToken;
    modifiers: ModifierNode[];
    prepPhrases: PrepPhraseNode[];
}

export interface CompoundNounPhrase {
    kind: 'compound-np';
    id: string;
    conjunction: DiagramToken;
    items: NounPhraseBranch[];
    sharedModifiers: ModifierNode[];
}

export type ComplementSlot =
    | {
          kind: 'direct-object';
          target: NounPhraseBranch | CompoundNounPhrase;
          objectiveComplement?: ModifierNode | NounPhraseBranch;
      }
    | { kind: 'predicate-nominative'; target: NounPhraseBranch | CompoundNounPhrase }
    | {
          kind: 'predicate-adjective';
          target:
              | ModifierNode
              | { kind: 'compound-adj'; conjunction: DiagramToken; items: ModifierNode[] };
      };

export interface PredicateBranch {
    id: string;
    verbs: DiagramToken[];
    complement?: ComplementSlot;
    indirectObject?: NounPhraseBranch | CompoundNounPhrase;
    modifiers: ModifierNode[];
    prepPhrases: PrepPhraseNode[];
}

export interface ClauseNode {
    id: string;
    clauseType: 'main' | 'coordinated' | 'subordinate' | 'relative';
    sentenceMood: 'declarative' | 'interrogative' | 'imperative' | 'exclamative';
    expletive?: DiagramToken;
    interjection?: DiagramToken;
    subject: NounPhraseBranch | CompoundNounPhrase;
    predicate:
        | PredicateBranch
        | {
              kind: 'compound-predicate';
              id: string;
              conjunction: DiagramToken;
              branches: PredicateBranch[];
          };
    connector?: {
        kind: 'coordinating' | 'subordinating' | 'relative';
        token?: DiagramToken;
        attachToNodeId: string;
    };
}

export interface DiagramLayoutLine {
    id: string;
    kind:
        | 'baseline'
        | 'subject-verb-divider'
        | 'direct-object-divider'
        | 'predicate-complement-slant'
        | 'modifier-slant'
        | 'sub-modifier-elbow'
        | 'prep-slant'
        | 'prep-object-line'
        | 'io-slant'
        | 'io-line'
        | 'compound-fork'
        | 'conjunction-dashed'
        | 'clause-connector-dashed'
        | 'floating-platform';
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    dashed?: boolean;
    strokeWidth?: number;
    nodeId?: string;
}

export interface DiagramLayoutLabel {
    id: string;
    nodeId: string;
    text: string;
    x: number;
    y: number;
    angleDeg?: number;
    anchor: 'start' | 'middle' | 'end';
    role: GrammarRole;
    pos: PosTag;
    isImplied?: boolean;
}

export interface DiagramLayoutResult {
    ok: true;
    inputSentence: string;
    normalizedSentence: string;
    mood: ClauseNode['sentenceMood'];
    clauses: ClauseNode[];
    tokens: DiagramToken[];
    lines: DiagramLayoutLine[];
    labels: DiagramLayoutLabel[];
    bounds: { width: number; height: number; viewBox: string };
    warnings: string[];
    svgMarkup: string;
}

export interface DiagramErrorResult {
    ok: false;
    error: string;
}

export type SentenceDiagramResult = DiagramLayoutResult | DiagramErrorResult;

export interface SentencePreset {
    id: string;
    label: string;
    patternTag: string;
    sentence: string;
}

export const SENTENCE_PRESETS: SentencePreset[] = [
    {
        id: 'simple-modifiers',
        label: 'Simple + Adverbs',
        patternTag: 'Subject | Verb | Direct Object',
        sentence: 'The curious student solved the hard problem quickly.',
    },
    {
        id: 'prep-phrases',
        label: 'Prepositional Phrases',
        patternTag: 'Adjectival & Adverbial PPs',
        sentence: 'A bright student in the library read an interesting book on grammar.',
    },
    {
        id: 'linking-verb',
        label: 'Linking Verb + PA',
        patternTag: 'Verb \\ Predicate Adjective',
        sentence: 'The new formula seemed very clear to the students.',
    },
    {
        id: 'compound',
        label: 'Compound Subject & Verb',
        patternTag: 'Parallel Dashed Forks',
        sentence: 'Maya and Leo wrote clear notes and studied biology.',
    },
    {
        id: 'indirect-object',
        label: 'Indirect Object',
        patternTag: 'Understood (x) Shelf',
        sentence: 'The professor gave every student a detailed rubric.',
    },
    {
        id: 'question',
        label: 'Question (Inverted)',
        patternTag: 'Aux Rejoined to Verb',
        sentence: 'Did the class finish the lab report?',
    },
];

// ── POS & Role Labels ─────────────────────────────────────────────────────────

const POS_LABELS: Record<PosTag, string> = {
    DT: 'Determiner',
    PRP: 'Personal Pronoun',
    'PRP$': 'Possessive Pronoun',
    NN: 'Singular Noun',
    NNS: 'Plural Noun',
    NNP: 'Proper Noun',
    POS: 'Possessive Noun',
    JJ: 'Adjective',
    JJR: 'Comparative Adjective',
    JJS: 'Superlative Adjective',
    RB: 'Adverb',
    RBR: 'Comparative Adverb',
    RBS: 'Superlative Adverb',
    VB: 'Base Verb',
    VBD: 'Past-Tense Verb',
    VBP: 'Present Verb',
    VBZ: '3rd-Person Verb',
    VBG: 'Participle / Gerund',
    VBN: 'Past Participle',
    MD: 'Modal Auxiliary',
    IN: 'Preposition',
    TO: 'Preposition / Infinitive Marker',
    CC: 'Coordinating Conjunction',
    SCONJ: 'Subordinating Conjunction',
    WDT: 'Wh-Determiner',
    WP: 'Wh-Pronoun',
    WRB: 'Wh-Adverb',
    CD: 'Cardinal Number',
    EX: 'Existential Expletive',
    UH: 'Interjection',
    RP: 'Particle',
};

const ROLE_LABELS: Record<GrammarRole, string> = {
    subject: 'Subject',
    verb: 'Main Verb',
    auxiliary: 'Auxiliary Verb',
    'direct-object': 'Direct Object',
    'indirect-object': 'Indirect Object',
    'predicate-nominative': 'Predicate Nominative',
    'predicate-adjective': 'Predicate Adjective',
    'objective-complement': 'Objective Complement',
    adjective: 'Adjective Modifier',
    determiner: 'Determiner Modifier',
    adverb: 'Adverb Modifier',
    'adverb-of-modifier': 'Adverb Modifying a Modifier',
    preposition: 'Preposition',
    'object-of-preposition': 'Object of Preposition',
    conjunction: 'Coordinating Conjunction',
    'subordinating-conjunction': 'Subordinating Conjunction',
    expletive: 'Expletive (Introductory)',
    interjection: 'Interjection',
};

// ── Closed-Class Lexicons ─────────────────────────────────────────────────────

const DETERMINERS = new Set([
    'a', 'an', 'the', 'this', 'that', 'these', 'those', 'every', 'each', 'some',
    'any', 'no', 'all', 'both', 'many', 'few', 'several', 'most', 'much', 'another',
    'either', 'neither',
]);

const POSSESSIVE_PRONOUNS = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their']);

const SUBJECT_PRONOUNS = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they']);
const OBJECT_PRONOUNS = new Set(['me', 'him', 'us', 'them']);

const MODALS = new Set([
    'can', 'could', 'may', 'might', 'must', 'shall', 'should', 'will', 'would',
]);

const BE_VERBS = new Set(['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being']);
const HAVE_VERBS = new Set(['have', 'has', 'had']);
const DO_VERBS = new Set(['do', 'does', 'did']);

const STRICT_LINKING_VERBS = new Set([
    'be', 'am', 'is', 'are', 'was', 'were', 'seem', 'seems', 'seemed',
    'appear', 'appears', 'appeared', 'become', 'becomes', 'became',
    'remain', 'remains', 'remained', 'stay', 'stays', 'stayed',
]);

const SENSORY_LINKING_VERBS = new Set([
    'feel', 'feels', 'felt', 'look', 'looks', 'looked',
    'sound', 'sounds', 'sounded', 'taste', 'tastes', 'tasted',
    'smell', 'smells', 'smelled', 'grow', 'grows', 'grew',
    'turn', 'turns', 'turned', 'prove', 'proves', 'proved',
]);

const DITRANSITIVE_VERBS = new Set([
    'give', 'gives', 'gave', 'send', 'sends', 'sent', 'show', 'shows', 'showed',
    'tell', 'tells', 'told', 'offer', 'offers', 'offered', 'hand', 'hands', 'handed',
    'teach', 'teaches', 'taught', 'bring', 'brings', 'brought', 'buy', 'buys', 'bought',
    'lend', 'lends', 'lent', 'write', 'writes', 'wrote', 'ask', 'asks', 'asked',
    'pass', 'passes', 'passed', 'award', 'awards', 'awarded', 'grant', 'grants', 'granted',
    'assign', 'assigns', 'assigned',
]);

const PREPOSITIONS = new Set([
    'about', 'above', 'across', 'after', 'against', 'along', 'among', 'around',
    'at', 'before', 'behind', 'below', 'beneath', 'beside', 'between', 'beyond',
    'by', 'down', 'during', 'except', 'for', 'from', 'in', 'inside', 'into',
    'like', 'near', 'of', 'off', 'on', 'onto', 'out', 'outside', 'over', 'past',
    'since', 'through', 'throughout', 'to', 'toward', 'towards', 'under', 'underneath',
    'until', 'up', 'upon', 'with', 'within', 'without',
]);

const COORDINATING_CONJ = new Set(['and', 'but', 'or', 'nor', 'yet', 'so']);

const SUBORDINATING_CONJ = new Set([
    'because', 'although', 'though', 'while', 'if', 'unless', 'since', 'when',
    'whenever', 'where', 'wherever', 'before', 'after', 'until', 'once', 'whereas',
]);

const RELATIVE_PRONOUNS = new Set(['who', 'whom', 'whose', 'which', 'that']);
const WH_PRONOUNS = new Set(['who', 'whom', 'what']);
const WH_ADVERBS = new Set(['how', 'when', 'where', 'why']);
const INTERJECTIONS = new Set(['yes', 'no', 'well', 'oh', 'hey', 'please', 'wow']);

const COMMON_ADVERBS = new Set([
    'very', 'quite', 'rather', 'too', 'so', 'really', 'extremely', 'fairly', 'almost',
    'always', 'never', 'often', 'sometimes', 'usually', 'seldom', 'rarely', 'already',
    'soon', 'now', 'then', 'here', 'there', 'today', 'yesterday', 'tomorrow',
    'well', 'not', "n't", 'just', 'only', 'also',
    'even', 'still', 'again', 'away', 'back', 'down', 'up', 'out', 'off', 'together',
    'quickly', 'slowly', 'carefully', 'quietly', 'clearly', 'easily', 'loudly',
]);

const COMMON_ADJECTIVES = new Set([
    'good', 'bad', 'new', 'old', 'young', 'big', 'small', 'large', 'little', 'long',
    'short', 'tall', 'high', 'low', 'hard', 'easy', 'clear', 'bright', 'dark', 'curious',
    'interesting', 'detailed', 'complex', 'simple', 'important', 'ready', 'happy', 'sad',
    'angry', 'calm', 'quiet', 'loud', 'fast', 'slow', 'red', 'blue', 'green', 'yellow',
    'black', 'white', 'fresh', 'warm', 'cold', 'hot', 'cool', 'strong', 'weak', 'early',
    'late', 'first', 'last', 'next', 'final', 'main', 'major', 'minor', 'free', 'full',
    'empty', 'heavy', 'light', 'deep', 'wide', 'narrow', 'smart', 'clever', 'kind', 'wise',
    'sharp', 'smooth', 'rough', 'sweet', 'sour', 'spicy', 'ancient', 'modern', 'famous',
    'difficult', 'fascinating', 'accurate', 'diligent', 'eager', 'calm', 'tired',
    'concise', 'precise', 'imprecise', 'useful', 'wise', 'unwise',
]);

const ISE_IZE_ADJECTIVES = new Set(['concise', 'precise', 'imprecise', 'wise', 'unwise']);

const AMBIGUOUS_BASE_PAST_VERBS = new Set([
    'read', 'cut', 'put', 'set', 'let', 'hit', 'hurt', 'cost', 'shut', 'spread',
    'burst', 'cast', 'split', 'quit', 'beat', 'bet', 'fit', 'rid', 'shed', 'slit',
    'spit', 'thrust', 'wed', 'wet',
]);

const IRREGULAR_PAST_VERBS = new Set([
    'wrote', 'read', 'gave', 'took', 'made', 'saw', 'came', 'went', 'got', 'found',
    'knew', 'thought', 'told', 'became', 'left', 'felt', 'put', 'brought', 'began',
    'kept', 'held', 'stood', 'heard', 'let', 'meant', 'set', 'met', 'ran', 'paid',
    'sat', 'spoke', 'led', 'grew', 'lost', 'fell', 'sent', 'built', 'understood',
    'drew', 'broke', 'spent', 'cut', 'rose', 'drove', 'bought', 'wore', 'chose',
    'taught', 'caught', 'ate', 'drank', 'sang', 'rang', 'swam', 'flew', 'threw',
    'won', 'slept', 'won', 'struck', 'solved', 'studied', 'finished', 'started',
]);

const COMMON_BASE_VERBS = new Set([
    'solve', 'read', 'write', 'study', 'give', 'finish', 'seem', 'appear', 'become',
    'make', 'take', 'see', 'come', 'go', 'get', 'find', 'know', 'think', 'tell',
    'feel', 'put', 'bring', 'begin', 'keep', 'hold', 'stand', 'hear', 'let', 'mean',
    'set', 'meet', 'run', 'pay', 'sit', 'speak', 'lead', 'grow', 'lose', 'fall',
    'send', 'build', 'understand', 'draw', 'break', 'spend', 'cut', 'rise', 'drive',
    'buy', 'wear', 'choose', 'teach', 'catch', 'eat', 'drink', 'sing', 'ring', 'swim',
    'fly', 'throw', 'win', 'sleep', 'close', 'open', 'check', 'review', 'explain',
    'help', 'work', 'play', 'walk', 'talk', 'look', 'watch', 'listen', 'learn',
    'love', 'like', 'hate', 'want', 'need', 'use', 'try', 'ask', 'answer', 'show',
    'leave', 'forget', 'remember', 'create', 'design', 'pass', 'succeed', 'fail',
    'arrive', 'bark', 'chase', 'paint', 'bake', 'cook', 'clean', 'carry', 'move',
    'test', 'verify', 'detect', 'analyze', 'measure', 'compare', 'compute', 'describe',
]);

const NUMBER_WORDS = new Set([
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'twenty', 'thirty', 'hundred', 'thousand', 'million',
]);

const LY_NON_ADVERBS = new Set(['family', 'early', 'friendly', 'lovely', 'lonely', 'silly', 'ugly', 'holy']);

const COMMON_NOUNS = new Set([
    'student', 'students', 'teacher', 'teachers', 'professor', 'professors', 'class',
    'book', 'books', 'library', 'grammar', 'formula', 'formulas', 'notes', 'note',
    'biology', 'chemistry', 'physics', 'math', 'history', 'rubric', 'report', 'reports',
    'lab', 'problem', 'problems', 'exam', 'exams', 'quiz', 'quizzes', 'test', 'tests',
    'question', 'questions', 'answer', 'answers', 'concept', 'concepts', 'dog', 'dogs',
    'cat', 'cats', 'bird', 'birds', 'desk', 'desks', 'room', 'rooms', 'door', 'doors',
    'bell', 'bells', 'boy', 'boys', 'girl', 'girls', 'man', 'men', 'woman', 'women',
    'child', 'children', 'person', 'people', 'friend', 'friends', 'team', 'captain',
    'day', 'time', 'night', 'morning', 'afternoon', 'evening', 'water', 'food', 'coffee',
    'paper', 'essay', 'chapter', 'sentence', 'sentences', 'word', 'words', 'phrase',
    'clause', 'park', 'house', 'home', 'school', 'college', 'university', 'city',
    'town', 'world', 'car', 'cars', 'train', 'bus', 'letter', 'email', 'message',
    'gift', 'flowers', 'apple', 'apples', 'pear', 'pears', 'orange', 'oranges',
    'cake', 'pie', 'music', 'song', 'game',
]);

// ── Tokenizer ─────────────────────────────────────────────────────────────────

interface RawToken {
    text: string;
    lower: string;
    hasLeadingComma: boolean;
    hasTrailingComma: boolean;
    hasTrailingSemicolon: boolean;
    isCapitalized: boolean;
    isSentenceStart: boolean;
}

const CONTRACTION_MAP: Record<string, string[]> = {
    "don't": ['do', "n't"],
    "doesn't": ['does', "n't"],
    "didn't": ['did', "n't"],
    "can't": ['can', "n't"],
    "couldn't": ['could', "n't"],
    "won't": ['will', "n't"],
    "wouldn't": ['would', "n't"],
    "shan't": ['shall', "n't"],
    "shouldn't": ['should', "n't"],
    "isn't": ['is', "n't"],
    "aren't": ['are', "n't"],
    "wasn't": ['was', "n't"],
    "weren't": ['were', "n't"],
    "hasn't": ['has', "n't"],
    "haven't": ['have', "n't"],
    "hadn't": ['had', "n't"],
    "mustn't": ['must', "n't"],
    "i'm": ['I', "'m"],
    "you're": ['you', "'re"],
    "we're": ['we', "'re"],
    "they're": ['they', "'re"],
    "i've": ['I', "'ve"],
    "you've": ['you', "'ve"],
    "we've": ['we', "'ve"],
    "they've": ['they', "'ve"],
    "i'll": ['I', "'ll"],
    "you'll": ['you', "'ll"],
    "he'll": ['he', "'ll"],
    "she'll": ['she', "'ll"],
    "it'll": ['it', "'ll"],
    "we'll": ['we', "'ll"],
    "they'll": ['they', "'ll"],
    "i'd": ['I', "'d"],
    "you'd": ['you', "'d"],
    "he'd": ['he', "'d"],
    "she'd": ['she', "'d"],
    "we'd": ['we', "'d"],
    "they'd": ['they', "'d"],
    "he's": ['he', "'s"],
    "she's": ['she', "'s"],
    "it's": ['it', "'s"],
    "there's": ['there', "'s"],
    "that's": ['that', "'s"],
    "what's": ['what', "'s"],
    "who's": ['who', "'s"],
};

function tokenizeSentence(sentence: string): {
    tokens: RawToken[];
    mood: ClauseNode['sentenceMood'];
} {
    let working = sentence.trim();
    let mood: ClauseNode['sentenceMood'] = 'declarative';
    if (working.endsWith('?')) {
        mood = 'interrogative';
        working = working.slice(0, -1).trim();
    } else if (working.endsWith('!')) {
        mood = 'exclamative';
        working = working.slice(0, -1).trim();
    } else if (working.endsWith('.')) {
        working = working.slice(0, -1).trim();
    }

    // Normalize curly apostrophes/quotes
    working = working.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

    const rawChunks = working.split(/\s+/).filter(Boolean);
    const out: RawToken[] = [];

    for (let idx = 0; idx < rawChunks.length; idx++) {
        let chunk = rawChunks[idx];
        let hasLeadingComma = false;
        let hasTrailingComma = false;
        let hasTrailingSemicolon = false;

        // Strip wrapping quotes
        chunk = chunk.replace(/^["(]+/, '').replace(/[")]+$/, '');
        if (!chunk) continue;

        if (chunk.startsWith(',')) {
            hasLeadingComma = true;
            chunk = chunk.slice(1);
        }
        if (chunk.endsWith(',')) {
            hasTrailingComma = true;
            chunk = chunk.slice(0, -1);
        } else if (chunk.endsWith(';')) {
            hasTrailingSemicolon = true;
            chunk = chunk.slice(0, -1);
        }
        if (!chunk) continue;

        const lower = chunk.toLowerCase();
        const expanded = CONTRACTION_MAP[lower];
        if (expanded) {
            expanded.forEach((part, pIdx) => {
                const text =
                    pIdx === 0 && /^[A-Z]/.test(chunk) && part.toLowerCase() !== 'i'
                        ? part.charAt(0).toUpperCase() + part.slice(1)
                        : part;
                out.push({
                    text,
                    lower: part.toLowerCase(),
                    hasLeadingComma: pIdx === 0 ? hasLeadingComma : false,
                    hasTrailingComma: pIdx === expanded.length - 1 ? hasTrailingComma : false,
                    hasTrailingSemicolon: pIdx === expanded.length - 1 ? hasTrailingSemicolon : false,
                    isCapitalized: /^[A-Z]/.test(text),
                    isSentenceStart: idx === 0 && pIdx === 0,
                });
            });
            continue;
        }

        out.push({
            text: chunk,
            lower,
            hasLeadingComma,
            hasTrailingComma,
            hasTrailingSemicolon,
            isCapitalized: /^[A-Z]/.test(chunk),
            isSentenceStart: idx === 0,
        });
    }

    return { tokens: out, mood };
}

// ── Pass 1: Closed-Class + Morphological POS Tagging ──────────────────────────

function guessInitialPos(rt: RawToken): PosTag {
    const w = rt.lower;

    if (w === "n't") return 'RB';
    if (w === "'m" || w === "'re" || w === "'s") return 'VBZ';
    if (w === "'ve") return 'VBP';
    if (w === "'ll" || w === "'d") return 'MD';

    if (/^[0-9]+(?:[.,][0-9]+)?$/.test(w) || NUMBER_WORDS.has(w)) return 'CD';
    if (w.endsWith("'s") || (w.endsWith("'") && w.length > 2)) return 'POS';

    if (DETERMINERS.has(w)) return 'DT';
    if (POSSESSIVE_PRONOUNS.has(w)) return 'PRP$';
    if (SUBJECT_PRONOUNS.has(w) || OBJECT_PRONOUNS.has(w)) return 'PRP';
    if (MODALS.has(w)) return 'MD';
    if (BE_VERBS.has(w)) return w === 'was' || w === 'were' ? 'VBD' : w === 'is' || w === 'am' ? 'VBZ' : 'VBP';
    if (HAVE_VERBS.has(w)) return w === 'had' ? 'VBD' : w === 'has' ? 'VBZ' : 'VBP';
    if (DO_VERBS.has(w)) return w === 'did' ? 'VBD' : w === 'does' ? 'VBZ' : 'VBP';
    if (COORDINATING_CONJ.has(w)) return 'CC';
    if (SUBORDINATING_CONJ.has(w)) return 'SCONJ';
    if (RELATIVE_PRONOUNS.has(w)) return w === 'that' ? 'WDT' : 'WP';
    if (WH_PRONOUNS.has(w)) return 'WP';
    if (WH_ADVERBS.has(w)) return 'WRB';
    if (w === 'to') return 'TO';
    if (PREPOSITIONS.has(w)) return 'IN';
    if (COMMON_ADVERBS.has(w)) return 'RB';
    if (COMMON_ADJECTIVES.has(w)) return 'JJ';
    if (IRREGULAR_PAST_VERBS.has(w)) return 'VBD';
    if (COMMON_NOUNS.has(w) && !(rt.isSentenceStart && COMMON_BASE_VERBS.has(w))) {
        return w.endsWith('s') && !w.endsWith('ss') ? 'NNS' : 'NN';
    }
    if (COMMON_BASE_VERBS.has(w)) return 'VB';
    if (COMMON_NOUNS.has(w)) return w.endsWith('s') && !w.endsWith('ss') ? 'NNS' : 'NN';
    if (INTERJECTIONS.has(w) && rt.isSentenceStart) return 'UH';

    // Morphological rules
    if (w.endsWith('ly') && w.length > 4 && !LY_NON_ADVERBS.has(w)) return 'RB';
    if (/(?:ness|ment|tion|sion|ity|ance|ence|ship|ism|ist|ology)$/.test(w)) return 'NN';
    if (/(?:ous|ful|less|able|ible|ive|al|ic|ish|ary|ory)$/.test(w)) return 'JJ';
    if (w.endsWith('ing') && w.length > 4) return 'VBG';
    if (w.endsWith('ed') && w.length > 3) return 'VBD';
    if (/(?:ize|ise|ify)$/.test(w) && !ISE_IZE_ADJECTIVES.has(w)) return 'VB';
    if (rt.isCapitalized && !rt.isSentenceStart) return 'NNP';
    if (w.endsWith('s') && w.length > 3 && !w.endsWith('ss') && !w.endsWith('us')) return 'NNS';

    return rt.isCapitalized ? 'NNP' : 'NN';
}

function canBeVerb(rt: RawToken, pos: PosTag): boolean {
    const w = rt.lower;
    if (
        pos === 'VB' ||
        pos === 'VBD' ||
        pos === 'VBP' ||
        pos === 'VBZ' ||
        pos === 'MD' ||
        BE_VERBS.has(w) ||
        HAVE_VERBS.has(w) ||
        DO_VERBS.has(w) ||
        MODALS.has(w) ||
        IRREGULAR_PAST_VERBS.has(w) ||
        COMMON_BASE_VERBS.has(w) ||
        STRICT_LINKING_VERBS.has(w) ||
        SENSORY_LINKING_VERBS.has(w) ||
        DITRANSITIVE_VERBS.has(w)
    ) {
        return true;
    }
    // Regular -s 3rd person verb or -ed past tense
    if ((pos === 'NNS' || pos === 'NN') && w.endsWith('s') && w.length > 3 && !COMMON_NOUNS.has(w)) {
        return true;
    }
    return false;
}

function isLinkingVerbWord(w: string): boolean {
    return STRICT_LINKING_VERBS.has(w) || SENSORY_LINKING_VERBS.has(w);
}

function isFiniteAuxWord(w: string): boolean {
    return BE_VERBS.has(w) || HAVE_VERBS.has(w) || DO_VERBS.has(w) || MODALS.has(w);
}

// ── AST Builder Helpers ───────────────────────────────────────────────────────

interface TaggedWord {
    id: string;
    index: number;
    raw: RawToken;
    pos: PosTag;
    role: GrammarRole;
    modifiesId?: string;
    explanation: string;
    isImplied?: boolean;
}

function makeTaggedWord(index: number, raw: RawToken, pos: PosTag): TaggedWord {
    return {
        id: `tok-${index}`,
        index,
        raw,
        pos,
        role: 'subject',
        explanation: `${POS_LABELS[pos] ?? pos}.`,
    };
}

function toModifierNode(w: TaggedWord, headId: string, subModifiers: ModifierNode[] = []): ModifierNode {
    if (w.pos === 'DT' || w.pos === 'PRP$' || w.pos === 'WDT') {
        w.role = 'determiner';
        w.explanation = `"${w.raw.text}" is a determiner modifying the noun; it hangs on a 45-degree diagonal beneath it.`;
    } else if (w.pos === 'RB' || w.pos === 'RBR' || w.pos === 'RBS' || w.pos === 'WRB') {
        w.role = subModifiers.length > 0 ? 'adverb' : 'adverb';
        w.explanation = `"${w.raw.text}" is an adverb modifying its head word on a diagonal line.`;
    } else {
        w.role = 'adjective';
        w.explanation = `"${w.raw.text}" modifies the noun on a 45-degree diagonal line beneath it.`;
    }
    w.modifiesId = headId;
    return {
        id: `mod-${w.id}`,
        token: toDiagramToken(w),
        subModifiers,
    };
}

function toDiagramToken(w: TaggedWord): DiagramToken {
    return {
        id: w.id,
        index: w.index,
        text: w.raw.text,
        pos: w.pos,
        posLabel: POS_LABELS[w.pos] ?? w.pos,
        role: w.role,
        roleLabel: ROLE_LABELS[w.role] ?? w.role,
        modifiesId: w.modifiesId,
        explanation: w.explanation,
        isImplied: w.isImplied,
    };
}

function makeImpliedYou(nextIndex: number): TaggedWord {
    return {
        id: `tok-implied-${nextIndex}`,
        index: nextIndex,
        raw: {
            text: '(you)',
            lower: '(you)',
            hasLeadingComma: false,
            hasTrailingComma: false,
            hasTrailingSemicolon: false,
            isCapitalized: false,
            isSentenceStart: false,
        },
        pos: 'PRP',
        role: 'subject',
        isImplied: true,
        explanation:
            'Imperative sentences omit the subject "you"; Reed-Kellogg notation places (you) in parentheses on the subject baseline.',
    };
}

// Parse a contiguous slice [start..end) as either a single NP or Compound NP (with PPs if attachPps)
function parseNounPhrase(
    words: TaggedWord[],
    start: number,
    end: number,
    headRole: 'subject' | 'direct-object' | 'indirect-object' | 'predicate-nominative' | 'object-of-preposition',
    nodePrefix: string
): {
    np: NounPhraseBranch | CompoundNounPhrase;
    nextIndex: number;
} {
    // Helper to parse a single simple NP (modifiers + head noun) stopping at CC / IN / verb / end
    const parseSingleNp = (sIdx: number, limit: number, idSuffix: string): { branch: NounPhraseBranch; next: number } => {
        if (sIdx >= limit || sIdx < 0 || !words[sIdx]) {
            const placeholder = makeImpliedYou(words.length + 1);
            placeholder.raw = { ...placeholder.raw, text: '...', lower: '...' };
            placeholder.role = headRole;
            placeholder.explanation = 'Incomplete noun phrase.';
            return {
                branch: {
                    kind: 'np',
                    id: `${nodePrefix}-${idSuffix}`,
                    head: toDiagramToken(placeholder),
                    modifiers: [],
                    prepPhrases: [],
                },
                next: limit,
            };
        }

        // Collect pre-head tokens until we hit a boundary
        let j = sIdx;
        const span: TaggedWord[] = [];
        while (j < limit) {
            const w = words[j];
            if (w.pos === 'CC' || w.pos === 'IN' || w.pos === 'TO' || w.pos === 'SCONJ') break;
            if (w.raw.hasLeadingComma || (span.length > 0 && words[j - 1].raw.hasTrailingComma)) break;
            // Stop if we already have at least one noun/pronoun and encounter a verb, adverb, adjective, or new NP opener (DT/PRP$)
            const hasNounAlready = span.some(
                (t) => t.pos === 'NN' || t.pos === 'NNS' || t.pos === 'NNP' || t.pos === 'PRP' || t.pos === 'WP'
            );
            if (hasNounAlready) {
                if (canBeVerb(w.raw, w.pos)) break;
                if (w.pos === 'JJ' || w.pos === 'JJR' || w.pos === 'JJS') break;
                if (w.pos === 'RB' || w.pos === 'RBR' || w.pos === 'RBS') break;
                if (w.pos === 'DT' || w.pos === 'PRP$' || w.pos === 'CD') break;
            }
            span.push(w);
            j += 1;
            // If pronoun is encountered as head (not PRP$), stop NP immediately
            if (w.pos === 'PRP' || w.pos === 'WP' || w.pos === 'WDT') break;
        }

        if (span.length === 0) {
            // Fallback: consume one token
            const fallback = words[sIdx];
            fallback.role = headRole;
            return {
                branch: {
                    kind: 'np',
                    id: `${nodePrefix}-${idSuffix}`,
                    head: toDiagramToken(fallback),
                    modifiers: [],
                    prepPhrases: [],
                },
                next: sIdx + 1,
            };
        }

        // Rightmost token is the head noun
        const headWord = span[span.length - 1];
        if (headWord.pos === 'JJ' || (headWord.pos === 'VB' && COMMON_NOUNS.has(headWord.raw.lower))) {
            // If a word was tagged JJ or homograph VB in noun slot, treat as NN
            headWord.pos = 'NN';
        }
        headWord.role = headRole;
        headWord.explanation =
            headRole === 'subject'
                ? `"${headWord.raw.text}" is the simple subject, placed to the left of the bisecting vertical divider.`
                : headRole === 'direct-object'
                  ? `"${headWord.raw.text}" is the direct object receiving the verb's action after a baseline-stopping vertical line.`
                  : headRole === 'indirect-object'
                    ? `"${headWord.raw.text}" is the indirect object, placed on a horizontal shelf beneath the verb.`
                    : headRole === 'predicate-nominative'
                      ? `"${headWord.raw.text}" is a predicate nominative renaming the subject after a backward-leaning slant (\\).`
                      : `"${headWord.raw.text}" is the object of the preposition on the horizontal shelf.`;

        const modifiers: ModifierNode[] = [];
        for (let m = 0; m < span.length - 1; m++) {
            const cur = span[m];
            // Check if cur is an adverb modifying the following adjective (e.g. "very bright student")
            if (
                (cur.pos === 'RB' || cur.pos === 'RBR' || cur.pos === 'RBS') &&
                m + 1 < span.length - 1 &&
                (span[m + 1].pos === 'JJ' || span[m + 1].pos === 'JJR' || span[m + 1].pos === 'JJS' || span[m + 1].pos === 'VBG' || span[m + 1].pos === 'VBN')
            ) {
                const adjWord = span[m + 1];
                cur.role = 'adverb-of-modifier';
                cur.modifiesId = adjWord.id;
                cur.explanation = `"${cur.raw.text}" modifies the adjective "${adjWord.raw.text}" via an elbow branch off its diagonal.`;
                const subMod: ModifierNode = {
                    id: `submod-${cur.id}`,
                    token: toDiagramToken(cur),
                    subModifiers: [],
                };
                modifiers.push(toModifierNode(adjWord, headWord.id, [subMod]));
                m += 1;
                continue;
            }
            // Noun adjunct (e.g. "lab report") behaves as adjective modifier
            if (cur.pos === 'NN' || cur.pos === 'NNS' || cur.pos === 'NNP') {
                cur.role = 'adjective';
                cur.modifiesId = headWord.id;
                cur.explanation = `"${cur.raw.text}" acts as a noun adjunct modifying "${headWord.raw.text}" on a 45-degree diagonal.`;
                modifiers.push({
                    id: `mod-${cur.id}`,
                    token: toDiagramToken(cur),
                    subModifiers: [],
                });
                continue;
            }
            modifiers.push(toModifierNode(cur, headWord.id));
        }

        // Update head token after setting modifiers
        return {
            branch: {
                kind: 'np',
                id: `${nodePrefix}-${idSuffix}`,
                head: toDiagramToken(headWord),
                modifiers,
                prepPhrases: [],
            },
            next: j,
        };
    };

    const first = parseSingleNp(start, end, 'np0');
    let cur = first.next;

    // Check for compound NP ("Maya and Leo", "Maya, Leo, and Priya", "apples, pears, and oranges")
    if (cur < end && words[cur].pos === 'CC') {
        const conjWord = words[cur];
        // Verify what follows CC looks like an NP (not a second verb for a compound predicate!)
        const afterCc = cur + 1;
        if (afterCc < end && !canBeVerb(words[afterCc].raw, words[afterCc].pos)) {
            const items: NounPhraseBranch[] = [first.branch];
            conjWord.role = 'conjunction';
            conjWord.explanation = `"${conjWord.raw.text}" joins parallel compound elements along a vertical dashed line.`;

            let scan = afterCc;
            while (scan < end) {
                const nextItem = parseSingleNp(scan, end, `np${items.length}`);
                items.push(nextItem.branch);
                scan = nextItem.next;
                if (scan < end && words[scan].pos === 'CC' && scan + 1 < end && !canBeVerb(words[scan + 1].raw, words[scan + 1].pos)) {
                    scan += 1;
                    continue;
                }
                break;
            }

            return {
                np: {
                    kind: 'compound-np',
                    id: `${nodePrefix}-compound`,
                    conjunction: toDiagramToken(conjWord),
                    items,
                    sharedModifiers: [],
                },
                nextIndex: scan,
            };
        }
    }

    // Comma-separated 3+ item series ("apples, pears, and oranges" / "Maya, Leo, and Priya")
    if (cur > start && cur < end && words[cur - 1]?.raw.hasTrailingComma) {
        const snap = words.slice(cur, end).map((w) => ({
            pos: w.pos,
            role: w.role,
            modifiesId: w.modifiesId,
            explanation: w.explanation,
        }));
        const items: NounPhraseBranch[] = [first.branch];
        let scan = cur;
        let foundConj: TaggedWord | null = null;

        while (scan < end) {
            if (words[scan].pos === 'CC') {
                const afterCc = scan + 1;
                if (afterCc < end && !canBeVerb(words[afterCc].raw, words[afterCc].pos)) {
                    foundConj = words[scan];
                    foundConj.role = 'conjunction';
                    foundConj.explanation = `"${foundConj.raw.text}" joins parallel compound elements along a vertical dashed line.`;
                    scan = afterCc;
                    while (scan < end) {
                        const tailItem = parseSingleNp(scan, end, `np${items.length}`);
                        items.push(tailItem.branch);
                        scan = tailItem.next;
                        if (scan < end && words[scan].pos === 'CC' && scan + 1 < end && !canBeVerb(words[scan + 1].raw, words[scan + 1].pos)) {
                            scan += 1;
                            continue;
                        }
                        break;
                    }
                }
                break;
            }

            if (canBeVerb(words[scan].raw, words[scan].pos)) {
                break;
            }

            const midItem = parseSingleNp(scan, end, `np${items.length}`);
            if (midItem.next <= scan) break;
            items.push(midItem.branch);
            scan = midItem.next;

            if (scan < end && words[scan].pos === 'CC') {
                continue;
            }
            if (words[scan - 1]?.raw.hasTrailingComma && scan < end) {
                continue;
            }
            break;
        }

        if (foundConj && items.length >= 2) {
            return {
                np: {
                    kind: 'compound-np',
                    id: `${nodePrefix}-compound`,
                    conjunction: toDiagramToken(foundConj),
                    items,
                    sharedModifiers: [],
                },
                nextIndex: scan,
            };
        }

        // Restore snapshot if not a valid comma-conjunction NP series
        for (let k = 0; k < snap.length; k++) {
            const w = words[cur + k];
            w.pos = snap[k].pos;
            w.role = snap[k].role;
            w.modifiesId = snap[k].modifiesId;
            w.explanation = snap[k].explanation;
        }
    }

    return { np: first.branch, nextIndex: cur };
}

function parsePrepPhrase(
    words: TaggedWord[],
    start: number,
    end: number,
    attachesToId: string,
    prefix: string
): { pp: PrepPhraseNode; nextIndex: number } | null {
    if (start >= end || !words[start]) return null;
    const prepWord = words[start];
    if (prepWord.pos !== 'IN' && prepWord.pos !== 'TO') return null;
    if (start + 1 >= end) return null;

    prepWord.role = 'preposition';
    prepWord.modifiesId = attachesToId;
    prepWord.explanation = `"${prepWord.raw.text}" is a preposition placed on a 45-degree slant leading to its object shelf.`;

    const objParsed = parseNounPhrase(words, start + 1, end, 'object-of-preposition', `${prefix}-obj`);

    return {
        pp: {
            id: `${prefix}-pp`,
            preposition: toDiagramToken(prepWord),
            object: objParsed.np,
            attachesToId,
        },
        nextIndex: objParsed.nextIndex,
    };
}

// Find main verb boundary index inside a clause slice
function findVerbIndexInClause(words: TaggedWord[], start: number, end: number): number {
    // Skip initial subject NP (including determiners, adjectives, compound subject, and subject PPs)
    let i = start;
    if (i >= end) return -1;

    // Look for first clearly finite/auxiliary verb after at least one subject token
    // Wait: skip inside subject PPs (IN + NP) if a verb hasn't appeared yet!
    let sawSubjectToken = false;
    while (i < end) {
        const w = words[i];
        if (w.pos === 'CC' && sawSubjectToken) {
            i += 1;
            continue;
        }
        if ((w.pos === 'IN' || w.pos === 'TO') && sawSubjectToken) {
            // Skip prepositional phrase attached to subject
            i += 1;
            while (i < end) {
                const pw = words[i];
                if (canBeVerb(pw.raw, pw.pos) && pw.pos !== 'VBG' && pw.pos !== 'VBN' && pw.pos !== 'DT' && pw.pos !== 'JJ' && !COMMON_NOUNS.has(pw.raw.lower)) {
                    break;
                }
                if (pw.pos === 'NN' || pw.pos === 'NNS' || pw.pos === 'NNP' || pw.pos === 'PRP') {
                    i += 1;
                    // Check for compound object of preposition
                    if (i < end && words[i].pos === 'CC' && i + 1 < end && !canBeVerb(words[i + 1].raw, words[i + 1].pos)) {
                        i += 1;
                        continue;
                    }
                    break;
                }
                i += 1;
            }
            continue;
        }
        if (sawSubjectToken && canBeVerb(w.raw, w.pos)) {
            // Avoid mistaking noun adjunct or predicate noun for verb if word is strictly ambiguous like "study" after DT
            const prev = i > start ? words[i - 1] : null;
            if (prev && (prev.pos === 'DT' || prev.pos === 'PRP$' || prev.pos === 'JJ')) {
                sawSubjectToken = true;
                i += 1;
                continue;
            }
            // If w is a noun-verb homograph (e.g. "test") followed immediately by a clear unambiguous verb ("The lab test failed"), skip it
            if (
                COMMON_NOUNS.has(w.raw.lower) &&
                COMMON_BASE_VERBS.has(w.raw.lower) &&
                i + 1 < end &&
                canBeVerb(words[i + 1].raw, words[i + 1].pos) &&
                !COMMON_NOUNS.has(words[i + 1].raw.lower) &&
                words[i + 1].pos !== 'VBG' &&
                words[i + 1].pos !== 'VBN'
            ) {
                sawSubjectToken = true;
                i += 1;
                continue;
            }
            return i;
        }
        sawSubjectToken = true;
        i += 1;
    }
    return -1;
}

function isCompoundPredVerbStart(words: TaggedWord[], idx: number, end: number): boolean {
    if (idx < 0 || idx >= end) return false;
    let vIdx = idx;
    if (
        (words[vIdx].pos === 'RB' || words[vIdx].pos === 'RBR' || words[vIdx].pos === 'RBS') &&
        vIdx + 1 < end
    ) {
        vIdx += 1;
    }
    const w = words[vIdx];
    return (
        canBeVerb(w.raw, w.pos) &&
        w.pos !== 'VBG' &&
        w.pos !== 'VBN' &&
        (!COMMON_NOUNS.has(w.raw.lower) || w.pos === 'VB' || w.pos === 'VBD' || w.pos === 'VBZ')
    );
}

// Parse predicate from verbStart..end
function parsePredicateBranch(
    words: TaggedWord[],
    verbStart: number,
    end: number,
    branchId: string,
    injectedAux?: TaggedWord
): { branch: PredicateBranch; nextIndex: number } {
    const verbs: TaggedWord[] = [];
    const modifiers: ModifierNode[] = [];
    const prepPhrases: PrepPhraseNode[] = [];
    let i = verbStart;

    if (injectedAux) {
        injectedAux.role = 'auxiliary';
        verbs.push(injectedAux);
    }

    // Consume auxiliary/modal/main verbs + intervening adverbs (e.g. "did not quickly finish")
    while (i < end) {
        const w = words[i];
        if (
            isFiniteAuxWord(w.raw.lower) ||
            w.pos === 'MD' ||
            w.pos === 'VB' ||
            w.pos === 'VBD' ||
            w.pos === 'VBP' ||
            w.pos === 'VBZ' ||
            w.pos === 'VBG' ||
            w.pos === 'VBN' ||
            (verbs.length === 0 && canBeVerb(w.raw, w.pos))
        ) {
            // Stop if we already have a main non-aux verb and encounter a participle acting as adjective before noun?
            // e.g. "solved the smiling..." (unlikely right after solved without DT)
            if (
                verbs.length > 0 &&
                !isFiniteAuxWord(verbs[verbs.length - 1].raw.lower) &&
                verbs[verbs.length - 1].pos !== 'MD' &&
                w.pos !== 'VBG' &&
                w.pos !== 'VBN' &&
                w.pos !== 'VB'
            ) {
                break;
            }
            w.role = isFiniteAuxWord(w.raw.lower) || w.pos === 'MD' ? 'auxiliary' : 'verb';
            verbs.push(w);
            i += 1;
            continue;
        }

        // Adverbs inside verb phrase ("did not finish", "has already solved")
        if ((w.pos === 'RB' || w.pos === 'RBR' || w.pos === 'RBS') && i + 1 < end && canBeVerb(words[i + 1].raw, words[i + 1].pos)) {
            modifiers.push(toModifierNode(w, verbs[0]?.id ?? w.id));
            i += 1;
            continue;
        }

        break;
    }

    // Promote last verb in chain to 'verb' role for clear explanation
    if (verbs.length > 0) {
        for (let vIdx = 0; vIdx < verbs.length; vIdx++) {
            const vt = verbs[vIdx];
            if (vt.pos === 'NN' || vt.pos === 'NNS') {
                vt.pos = vt.raw.lower.endsWith('s') && !vt.raw.lower.endsWith('ss') ? 'VBZ' : 'VBP';
            }
            if (vIdx === verbs.length - 1) {
                vt.role = 'verb';
                vt.explanation = `"${vt.raw.text}" is the main verb sitting on the right side of the subject-verb divider.`;
            } else {
                vt.role = 'auxiliary';
                vt.explanation = `"${vt.raw.text}" is a helping (auxiliary) verb forming the compound verb phrase on the baseline.`;
            }
        }
    }

    const mainVerbWord = verbs[verbs.length - 1];
    const mainVerbId = mainVerbWord?.id ?? `${branchId}-verb`;
    const mainVerbLower = mainVerbWord?.raw.lower ?? '';
    const isStrictLinking = STRICT_LINKING_VERBS.has(mainVerbLower);
    const isSensoryLinking = SENSORY_LINKING_VERBS.has(mainVerbLower);
    const isDitransitive = DITRANSITIVE_VERBS.has(mainVerbLower);

    // Consume leading adverbs right after verb (e.g. "spoke clearly" or "studied hard")
    const BARE_ADVERB_AMBIGUOUS = new Set(['hard', 'fast', 'late', 'early', 'high', 'low']);
    while (
        i < end &&
        (words[i].pos === 'RB' ||
            words[i].pos === 'RBR' ||
            words[i].pos === 'RBS' ||
            (!isStrictLinking &&
                !isSensoryLinking &&
                BARE_ADVERB_AMBIGUOUS.has(words[i].raw.lower) &&
                (i + 1 >= end ||
                    words[i + 1].pos === 'IN' ||
                    words[i + 1].pos === 'TO' ||
                    words[i + 1].pos === 'CC' ||
                    words[i + 1].pos === 'SCONJ')))
    ) {
        if (BARE_ADVERB_AMBIGUOUS.has(words[i].raw.lower)) {
            words[i].pos = 'RB';
        }
        // Peek: if RB modifies a following predicate adjective ("seemed very clear"), break to handle in PA!
        if (
            (isStrictLinking || isSensoryLinking) &&
            i + 1 < end &&
            (words[i + 1].pos === 'JJ' || words[i + 1].pos === 'JJR' || words[i + 1].pos === 'JJS')
        ) {
            break;
        }
        modifiers.push(toModifierNode(words[i], mainVerbId));
        i += 1;
    }

    let complement: ComplementSlot | undefined;
    let indirectObject: NounPhraseBranch | CompoundNounPhrase | undefined;

    // Stop boundary for this branch: comma-separated parallel finite verb or CC followed by a finite verb (compound predicate!)
    let branchLimit = end;
    let ccBranchIdx = -1;
    for (let k = i; k < end; k++) {
        if (
            words[k].pos === 'CC' &&
            k + 1 < end &&
            isCompoundPredVerbStart(words, k + 1, end)
        ) {
            ccBranchIdx = k;
            break;
        }
    }
    if (ccBranchIdx !== -1) {
        branchLimit = ccBranchIdx;
        for (let k = i; k < ccBranchIdx; k++) {
            if (
                k > verbStart &&
                words[k - 1]?.raw.hasTrailingComma &&
                isCompoundPredVerbStart(words, k, ccBranchIdx)
            ) {
                branchLimit = k;
                break;
            }
        }
    }

    // Parse complement if not immediately starting with preposition or end
    const findAdjectiveAfterAdverbs = (startIdx: number, limit: number): number => {
        let k = startIdx;
        while (
            k < limit &&
            (words[k].pos === 'RB' || words[k].pos === 'RBR' || words[k].pos === 'RBS')
        ) {
            k += 1;
        }
        if (
            k < limit &&
            (words[k].pos === 'JJ' || words[k].pos === 'JJR' || words[k].pos === 'JJS')
        ) {
            return k;
        }
        return -1;
    };

    if (
        i < branchLimit &&
        words[i].pos !== 'IN' &&
        words[i].pos !== 'TO' &&
        !(i > verbStart && words[i - 1]?.raw.hasTrailingComma && words[i].pos === 'VBD')
    ) {
        // Case A: Linking verb + Predicate Adjective (including optional RB adverb like "very clear")
        if ((isStrictLinking || isSensoryLinking) && findAdjectiveAfterAdverbs(i, branchLimit) !== -1) {
            const parsePaItem = (idx: number): { node: ModifierNode; next: number } | null => {
                const adjIdx = findAdjectiveAfterAdverbs(idx, branchLimit);
                if (adjIdx === -1 || !words[adjIdx]) return null;
                const subMods: ModifierNode[] = [];
                let curIdx = idx;
                while (curIdx < adjIdx) {
                    const adv = words[curIdx];
                    adv.role = 'adverb-of-modifier';
                    subMods.push({
                        id: `sub-${adv.id}`,
                        token: toDiagramToken(adv),
                        subModifiers: [],
                    });
                    curIdx += 1;
                }
                const adj = words[adjIdx];
                adj.role = 'predicate-adjective';
                adj.explanation = `"${adj.raw.text}" is a predicate adjective describing the subject after a backward-leaning slant (\\).`;
                for (const sm of subMods) {
                    const orig = words.find((w) => w.id === sm.token.id);
                    if (orig) {
                        orig.modifiesId = adj.id;
                        orig.explanation = `"${orig.raw.text}" is an adverb modifying the predicate adjective "${adj.raw.text}".`;
                        sm.token = toDiagramToken(orig);
                    }
                }
                return {
                    node: {
                        id: `pa-${adj.id}`,
                        token: toDiagramToken(adj),
                        subModifiers: subMods,
                    },
                    next: adjIdx + 1,
                };
            };

            const firstPa = parsePaItem(i);
            if (firstPa) {
                i = firstPa.next;
                if (
                    i < branchLimit &&
                    words[i].pos === 'CC' &&
                    findAdjectiveAfterAdverbs(i + 1, branchLimit) !== -1
                ) {
                    const cc = words[i];
                    cc.role = 'conjunction';
                    cc.explanation = `"${cc.raw.text}" connects compound predicate adjectives on parallel shelves.`;
                    const items: ModifierNode[] = [firstPa.node];
                    i += 1;
                    while (i < branchLimit && findAdjectiveAfterAdverbs(i, branchLimit) !== -1) {
                        const nxt = parsePaItem(i);
                        if (!nxt) break;
                        items.push(nxt.node);
                        i = nxt.next;
                        if (
                            i < branchLimit &&
                            words[i].pos === 'CC' &&
                            findAdjectiveAfterAdverbs(i + 1, branchLimit) !== -1
                        ) {
                            i += 1;
                            continue;
                        }
                        break;
                    }
                    complement = {
                        kind: 'predicate-adjective',
                        target: {
                            kind: 'compound-adj',
                            conjunction: toDiagramToken(cc),
                            items,
                        },
                    };
                } else if (i > 0 && i < branchLimit && words[i - 1]?.raw.hasTrailingComma) {
                    // Comma-separated compound predicate adjectives ("clear, concise, and accurate")
                    const items: ModifierNode[] = [firstPa.node];
                    let scan = i;
                    let foundCc: TaggedWord | null = null;
                    const snap = words.slice(i, branchLimit).map((w) => ({
                        role: w.role,
                        modifiesId: w.modifiesId,
                        explanation: w.explanation,
                    }));

                    while (scan < branchLimit) {
                        if (
                            words[scan].pos === 'CC' &&
                            findAdjectiveAfterAdverbs(scan + 1, branchLimit) !== -1
                        ) {
                            foundCc = words[scan];
                            foundCc.role = 'conjunction';
                            foundCc.explanation = `"${foundCc.raw.text}" connects compound predicate adjectives on parallel shelves.`;
                            scan += 1;
                            while (scan < branchLimit && findAdjectiveAfterAdverbs(scan, branchLimit) !== -1) {
                                const nxt = parsePaItem(scan);
                                if (!nxt) break;
                                items.push(nxt.node);
                                scan = nxt.next;
                                if (
                                    scan < branchLimit &&
                                    words[scan].pos === 'CC' &&
                                    findAdjectiveAfterAdverbs(scan + 1, branchLimit) !== -1
                                ) {
                                    scan += 1;
                                    continue;
                                }
                                break;
                            }
                            break;
                        }
                        if (findAdjectiveAfterAdverbs(scan, branchLimit) === -1) break;
                        const midPa = parsePaItem(scan);
                        if (!midPa) break;
                        items.push(midPa.node);
                        scan = midPa.next;
                        if (scan < branchLimit && words[scan].pos === 'CC') continue;
                        if (words[scan - 1]?.raw.hasTrailingComma && scan < branchLimit) continue;
                        break;
                    }

                    if (foundCc && items.length >= 2) {
                        i = scan;
                        complement = {
                            kind: 'predicate-adjective',
                            target: {
                                kind: 'compound-adj',
                                conjunction: toDiagramToken(foundCc),
                                items,
                            },
                        };
                    } else {
                        for (let k = 0; k < snap.length; k++) {
                            const w = words[i + k];
                            w.role = snap[k].role;
                            w.modifiesId = snap[k].modifiesId;
                            w.explanation = snap[k].explanation;
                        }
                        complement = {
                            kind: 'predicate-adjective',
                            target: firstPa.node,
                        };
                    }
                } else {
                    complement = {
                        kind: 'predicate-adjective',
                        target: firstPa.node,
                    };
                }
            }
        } else if (isStrictLinking) {
            // Case B: Linking verb + Predicate Nominative
            const pn = parseNounPhrase(words, i, branchLimit, 'predicate-nominative', `${branchId}-pn`);
            complement = { kind: 'predicate-nominative', target: pn.np };
            i = pn.nextIndex;
        } else if (isDitransitive) {
            // Case C: Ditransitive verb -> check if two consecutive NPs (IO + DO)
            const firstNp = parseNounPhrase(words, i, branchLimit, 'indirect-object', `${branchId}-io`);
            const afterFirst = firstNp.nextIndex;
            if (
                afterFirst < branchLimit &&
                words[afterFirst].pos !== 'IN' &&
                words[afterFirst].pos !== 'TO' &&
                words[afterFirst].pos !== 'RB' &&
                words[afterFirst].pos !== 'CC'
            ) {
                indirectObject = firstNp.np;
                const doNp = parseNounPhrase(words, afterFirst, branchLimit, 'direct-object', `${branchId}-do`);
                complement = { kind: 'direct-object', target: doNp.np };
                i = doNp.nextIndex;
            } else {
                // Only one NP -> re-tag as direct-object
                const doNp = parseNounPhrase(words, i, branchLimit, 'direct-object', `${branchId}-do`);
                complement = { kind: 'direct-object', target: doNp.np };
                i = doNp.nextIndex;
            }
        } else {
            // Case D: Standard transitive action verb -> Direct Object
            const doNp = parseNounPhrase(words, i, branchLimit, 'direct-object', `${branchId}-do`);
            complement = { kind: 'direct-object', target: doNp.np };
            i = doNp.nextIndex;
        }
    }

    // Parse remaining trailing prepositional phrases and trailing adverbs
    while (i < branchLimit) {
        const w = words[i];
        if (w.pos === 'IN' || w.pos === 'TO') {
            // Attach to complement NP if it's an 'of' phrase directly following a DO/PN noun, otherwise attach to verb
            const attachTargetId =
                w.raw.lower === 'of' && complement && complement.kind !== 'predicate-adjective' && complement.target.kind === 'np'
                    ? complement.target.head.id
                    : mainVerbId;
            const ppRes = parsePrepPhrase(words, i, branchLimit, attachTargetId, `${branchId}-pp${prepPhrases.length}`);
            if (ppRes) {
                if (
                    attachTargetId !== mainVerbId &&
                    complement &&
                    complement.kind !== 'predicate-adjective' &&
                    complement.target.kind === 'np'
                ) {
                    complement.target.prepPhrases.push(ppRes.pp);
                } else {
                    prepPhrases.push(ppRes.pp);
                }
                i = ppRes.nextIndex;
                continue;
            }
        }
        if (w.pos === 'RB' || w.pos === 'RBR' || w.pos === 'RBS') {
            modifiers.push(toModifierNode(w, mainVerbId));
            i += 1;
            continue;
        }
        i += 1;
    }

    return {
        branch: {
            id: branchId,
            verbs: verbs.map(toDiagramToken),
            complement,
            indirectObject,
            modifiers,
            prepPhrases,
        },
        nextIndex: branchLimit,
    };
}

type ParseClauseOutcome =
    | { ok: true; clause: ClauseNode }
    | { ok: false; error: string };

function parseSingleClause(
    words: TaggedWord[],
    clauseId: string,
    clauseType: ClauseNode['clauseType'],
    mood: ClauseNode['sentenceMood'],
    connector?: ClauseNode['connector']
): ParseClauseOutcome {
    let idx = 0;
    const end = words.length;
    let expletive: DiagramToken | undefined;
    let interjection: DiagramToken | undefined;

    if (end === 0) {
        return {
            ok: false,
            error: 'Enter a complete clause with a subject and verb to generate a diagram.',
        };
    }

    // Leading interjection ("Yes,", "Well,", "Please")
    if (idx < end && words[idx].pos === 'UH') {
        words[idx].role = 'interjection';
        words[idx].explanation = `"${words[idx].raw.text}" is an interjection placed on a floating platform above the baseline.`;
        interjection = toDiagramToken(words[idx]);
        idx += 1;
        if (idx >= end) {
            return {
                ok: false,
                error: 'Add a subject and verb after the interjection to build a diagram.',
            };
        }
    }

    // Expletive "There" + BE_VERB + subject NP
    if (
        idx + 1 < end &&
        words[idx].raw.lower === 'there' &&
        BE_VERBS.has(words[idx + 1].raw.lower)
    ) {
        if (idx + 2 >= end) {
            return {
                ok: false,
                error: 'Finish typing the subject after "There is / There are" to build a diagram.',
            };
        }
        const expWord = words[idx];
        expWord.pos = 'EX';
        expWord.role = 'expletive';
        expWord.explanation =
            '"There" is an introductory expletive placed on a floating horizontal platform above the subject baseline.';
        expletive = toDiagramToken(expWord);

        const verbWord = words[idx + 1];
        verbWord.role = 'verb';
        verbWord.explanation = `"${verbWord.raw.text}" is the main verb following the introductory expletive.`;

        const subjParsed = parseNounPhrase(words, idx + 2, end, 'subject', `${clauseId}-subj`);
        let scan = subjParsed.nextIndex;
        const prepPhrases: PrepPhraseNode[] = [];
        while (scan < end) {
            if (words[scan].pos === 'IN' || words[scan].pos === 'TO') {
                const ppRes = parsePrepPhrase(words, scan, end, verbWord.id, `${clauseId}-pp${prepPhrases.length}`);
                if (ppRes) {
                    prepPhrases.push(ppRes.pp);
                    scan = ppRes.nextIndex;
                    continue;
                }
            }
            scan += 1;
        }
        return {
            ok: true,
            clause: {
                id: clauseId,
                clauseType,
                sentenceMood: mood,
                expletive,
                interjection,
                subject: subjParsed.np,
                predicate: {
                    id: `${clauseId}-pred0`,
                    verbs: [toDiagramToken(verbWord)],
                    modifiers: [],
                    prepPhrases,
                },
                connector,
            },
        };
    }

    // Wh-Interrogative with inverted auxiliary ("What did the team build?", "Where did she go?", "What is the formula?")
    if (
        mood === 'interrogative' &&
        idx + 2 < end &&
        (words[idx].pos === 'WP' || words[idx].pos === 'WRB') &&
        (isFiniteAuxWord(words[idx + 1].raw.lower) || words[idx + 1].pos === 'MD')
    ) {
        const whWord = words[idx];
        const auxWord = words[idx + 1];
        const subjParsed = parseNounPhrase(words, idx + 2, end, 'subject', `${clauseId}-subj`);
        let predStart = subjParsed.nextIndex;

        while (predStart < end && (words[predStart].pos === 'IN' || words[predStart].pos === 'TO')) {
            if (subjParsed.np.kind === 'np') {
                const pp = parsePrepPhrase(words, predStart, end, subjParsed.np.head.id, `${clauseId}-spp`);
                if (pp) {
                    subjParsed.np.prepPhrases.push(pp.pp);
                    predStart = pp.nextIndex;
                    continue;
                }
            }
            break;
        }

        const hasMainVerbAfterSubject =
            predStart < end &&
            (canBeVerb(words[predStart].raw, words[predStart].pos) ||
                (words[predStart].pos === 'RB' && predStart + 1 < end && canBeVerb(words[predStart + 1].raw, words[predStart + 1].pos)));

        const predRes = hasMainVerbAfterSubject
            ? parsePredicateBranch(words, predStart, end, `${clauseId}-pred0`, auxWord)
            : parsePredicateBranch(
                  words.slice(0, idx).concat([auxWord], words.slice(predStart)),
                  idx,
                  idx + 1 + (end - predStart),
                  `${clauseId}-pred0`
              );

        const mainVerb = predRes.branch.verbs[predRes.branch.verbs.length - 1];
        const mainVerbId = mainVerb?.id ?? `${clauseId}-pred0-verb`;
        const isStrictLinking = STRICT_LINKING_VERBS.has(mainVerb?.text.toLowerCase() ?? '');

        if (whWord.pos === 'WRB') {
            predRes.branch.modifiers.push(toModifierNode(whWord, mainVerbId));
        } else if (!predRes.branch.complement) {
            if (isStrictLinking) {
                whWord.role = 'predicate-nominative';
                whWord.explanation = `"${whWord.raw.text}" is the interrogative pronoun serving as predicate nominative.`;
                predRes.branch.complement = {
                    kind: 'predicate-nominative',
                    target: {
                        kind: 'np',
                        id: `${clauseId}-wh-pn`,
                        head: toDiagramToken(whWord),
                        modifiers: [],
                        prepPhrases: [],
                    },
                };
            } else {
                whWord.role = 'direct-object';
                whWord.explanation = `"${whWord.raw.text}" is the interrogative pronoun serving as the direct object of the verb.`;
                predRes.branch.complement = {
                    kind: 'direct-object',
                    target: {
                        kind: 'np',
                        id: `${clauseId}-wh-do`,
                        head: toDiagramToken(whWord),
                        modifiers: [],
                        prepPhrases: [],
                    },
                };
            }
        }

        return {
            ok: true,
            clause: {
                id: clauseId,
                clauseType,
                sentenceMood: mood,
                interjection,
                subject: subjParsed.np,
                predicate: predRes.branch,
                connector,
            },
        };
    }

    // Interrogative inversion ("Did the class finish the lab report?", "Is the formula clear?")
    if (
        mood === 'interrogative' &&
        idx + 1 < end &&
        (isFiniteAuxWord(words[idx].raw.lower) || words[idx].pos === 'MD')
    ) {
        const auxWord = words[idx];
        const subjParsed = parseNounPhrase(words, idx + 1, end, 'subject', `${clauseId}-subj`);
        let predStart = subjParsed.nextIndex;

        // Attach subject PPs if any before main verb
        while (predStart < end && (words[predStart].pos === 'IN' || words[predStart].pos === 'TO')) {
            if (subjParsed.np.kind === 'np') {
                const pp = parsePrepPhrase(words, predStart, end, subjParsed.np.head.id, `${clauseId}-spp`);
                if (pp) {
                    subjParsed.np.prepPhrases.push(pp.pp);
                    predStart = pp.nextIndex;
                    continue;
                }
            }
            break;
        }

        // If auxiliary is BE/HAVE with no following main verb ("Is the formula clear?"), treat aux as main verb!
        const hasMainVerbAfterSubject =
            predStart < end &&
            (canBeVerb(words[predStart].raw, words[predStart].pos) ||
                (words[predStart].pos === 'RB' && predStart + 1 < end && canBeVerb(words[predStart + 1].raw, words[predStart + 1].pos)));

        const predRes = hasMainVerbAfterSubject
            ? parsePredicateBranch(words, predStart, end, `${clauseId}-pred0`, auxWord)
            : parsePredicateBranch(
                  words.slice(0, idx).concat([auxWord], words.slice(predStart)),
                  idx,
                  idx + 1 + (end - predStart),
                  `${clauseId}-pred0`
              );

        return {
            ok: true,
            clause: {
                id: clauseId,
                clauseType,
                sentenceMood: mood,
                interjection,
                subject: subjParsed.np,
                predicate: predRes.branch,
                connector,
            },
        };
    }

    // Imperative detection (starts directly with base verb, invariant base/past homograph like "Read", or "Do not + VB")
    const firstWordLower = idx < end ? words[idx].raw.lower : '';
    const isAmbiguousPastImperative =
        idx < end &&
        mood !== 'interrogative' &&
        AMBIGUOUS_BASE_PAST_VERBS.has(firstWordLower) &&
        (idx + 1 >= end ||
            words[idx + 1].pos === 'DT' ||
            words[idx + 1].pos === 'PRP$' ||
            words[idx + 1].pos === 'PRP' ||
            words[idx + 1].pos === 'RB' ||
            words[idx + 1].pos === 'IN' ||
            words[idx + 1].pos === 'TO' ||
            words[idx + 1].pos === 'CC' ||
            findVerbIndexInClause(words, idx + 1, end) === -1);

    if (
        idx < end &&
        ((words[idx].pos === 'VB' && COMMON_BASE_VERBS.has(firstWordLower)) ||
            isAmbiguousPastImperative ||
            (DO_VERBS.has(firstWordLower) && idx + 1 < end && words[idx + 1].raw.lower === 'not'))
    ) {
        if (isAmbiguousPastImperative) {
            words[idx].pos = 'VB';
        }
        const implied = makeImpliedYou(end + 1);
        const predRes = parsePredicateBranch(words, idx, end, `${clauseId}-pred0`);
        return {
            ok: true,
            clause: {
                id: clauseId,
                clauseType,
                sentenceMood: mood === 'declarative' ? 'imperative' : mood,
                interjection,
                subject: {
                    kind: 'np',
                    id: `${clauseId}-subj-imp`,
                    head: toDiagramToken(implied),
                    modifiers: [],
                    prepPhrases: [],
                },
                predicate: predRes.branch,
                connector,
            },
        };
    }

    // Fronted object relative pronoun in a relative clause ("The book that Maya read", "The student whom I met")
    let relObjWord: TaggedWord | undefined;
    if (
        clauseType === 'relative' &&
        idx < end &&
        (words[idx].pos === 'WP' || words[idx].pos === 'WDT')
    ) {
        const prelimVerbIdx = findVerbIndexInClause(words, idx, end);
        if (prelimVerbIdx > idx + 1) {
            relObjWord = words[idx];
            idx += 1;
        }
    }

    // Standard Subject -> Verb -> Predicate
    const verbIdx = findVerbIndexInClause(words, idx, end);
    if (verbIdx === -1) {
        // Fallback: treat first token as subject, rest as empty predicate
        const subjParsed = parseNounPhrase(words, idx, end, 'subject', `${clauseId}-subj`);
        const predBranch: PredicateBranch = {
            id: `${clauseId}-pred0`,
            verbs: [],
            modifiers: [],
            prepPhrases: [],
        };
        return {
            ok: true,
            clause: {
                id: clauseId,
                clauseType,
                sentenceMood: mood,
                interjection,
                subject: subjParsed.np,
                predicate: predBranch,
                connector,
            },
        };
    }

    const subjParsed = parseNounPhrase(words, idx, verbIdx, 'subject', `${clauseId}-subj`);
    let scan = subjParsed.nextIndex;
    while (scan < verbIdx) {
        if (words[scan].pos === 'IN' || words[scan].pos === 'TO') {
            const attachId =
                subjParsed.np.kind === 'np'
                    ? subjParsed.np.head.id
                    : subjParsed.np.items[0]?.head.id ?? subjParsed.np.id;
            const pp = parsePrepPhrase(words, scan, verbIdx, attachId, `${clauseId}-spp${scan}`);
            if (pp) {
                if (subjParsed.np.kind === 'np') {
                    subjParsed.np.prepPhrases.push(pp.pp);
                } else if (subjParsed.np.items.length > 0) {
                    subjParsed.np.items[subjParsed.np.items.length - 1].prepPhrases.push(pp.pp);
                }
                scan = pp.nextIndex;
                continue;
            }
        }
        scan += 1;
    }

    // Parse primary predicate branch (and detect compound predicates!)
    const firstPred = parsePredicateBranch(words, verbIdx, end, `${clauseId}-pred0`);
    if (relObjWord && !firstPred.branch.complement) {
        const lastVerb = firstPred.branch.verbs[firstPred.branch.verbs.length - 1];
        const isRelLinking = STRICT_LINKING_VERBS.has(lastVerb?.text.toLowerCase() ?? '');
        if (isRelLinking) {
            relObjWord.role = 'predicate-nominative';
            relObjWord.explanation = `"${relObjWord.raw.text}" is the relative pronoun serving as predicate nominative.`;
            firstPred.branch.complement = {
                kind: 'predicate-nominative',
                target: {
                    kind: 'np',
                    id: `${clauseId}-rel-pn`,
                    head: toDiagramToken(relObjWord),
                    modifiers: [],
                    prepPhrases: [],
                },
            };
        } else {
            relObjWord.role = 'direct-object';
            relObjWord.explanation = `"${relObjWord.raw.text}" is the fronted relative pronoun serving as the direct object of the relative clause.`;
            firstPred.branch.complement = {
                kind: 'direct-object',
                target: {
                    kind: 'np',
                    id: `${clauseId}-rel-do`,
                    head: toDiagramToken(relObjWord),
                    modifiers: [],
                    prepPhrases: [],
                },
            };
        }
    }

    const startsCompoundPred =
        firstPred.nextIndex < end &&
        (words[firstPred.nextIndex].pos === 'CC' ||
            (firstPred.nextIndex > verbIdx &&
                words[firstPred.nextIndex - 1]?.raw.hasTrailingComma &&
                isCompoundPredVerbStart(words, firstPred.nextIndex, end)));

    if (startsCompoundPred) {
        let ccWord: TaggedWord | null =
            words[firstPred.nextIndex].pos === 'CC' ? words[firstPred.nextIndex] : null;
        const branches: PredicateBranch[] = [firstPred.branch];
        let pScan = ccWord ? firstPred.nextIndex + 1 : firstPred.nextIndex;
        while (pScan < end) {
            const nextPred = parsePredicateBranch(words, pScan, end, `${clauseId}-pred${branches.length}`);
            if (
                nextPred.branch.verbs.length > 0 ||
                nextPred.branch.complement ||
                nextPred.branch.modifiers.length > 0 ||
                nextPred.branch.prepPhrases.length > 0
            ) {
                branches.push(nextPred.branch);
            }
            pScan = nextPred.nextIndex > pScan ? nextPred.nextIndex : pScan + 1;
            if (pScan < end && words[pScan].pos === 'CC') {
                if (!ccWord) ccWord = words[pScan];
                pScan += 1;
                continue;
            }
            if (
                pScan < end &&
                pScan > verbIdx &&
                words[pScan - 1]?.raw.hasTrailingComma &&
                isCompoundPredVerbStart(words, pScan, end)
            ) {
                continue;
            }
            break;
        }
        if (ccWord && branches.length >= 2) {
            ccWord.role = 'conjunction';
            ccWord.explanation = `"${ccWord.raw.text}" connects parallel compound predicates along a vertical dashed line.`;
            return {
                ok: true,
                clause: {
                    id: clauseId,
                    clauseType,
                    sentenceMood: mood,
                    interjection,
                    subject: subjParsed.np,
                    predicate: {
                        kind: 'compound-predicate',
                        id: `${clauseId}-cpred`,
                        conjunction: toDiagramToken(ccWord),
                        branches,
                    },
                    connector,
                },
            };
        }
    }

    return {
        ok: true,
        clause: {
            id: clauseId,
            clauseType,
            sentenceMood: mood,
            interjection,
            subject: subjParsed.np,
            predicate: firstPred.branch,
            connector,
        },
    };
}

// ── Bottom-Up Footprint & SVG Geometry Engine ─────────────────────────────────

const MAIN_FONT_SIZE = 15;
const MOD_FONT_SIZE = 13;
const PADDING_X = 36;
const MOD_STEP_X = 30;

function estimateTextWidth(text: string, fontSize: number): number {
    let sum = 0;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if ("iltfrj.,'`|! ".includes(ch)) {
            sum += 0.36 * fontSize;
        } else if ('mwMW@'.includes(ch)) {
            sum += 0.8 * fontSize;
        } else if (/[A-Z]/.test(ch)) {
            sum += 0.64 * fontSize;
        } else {
            sum += 0.56 * fontSize;
        }
    }
    return sum;
}

interface BoxFootprint {
    width: number;
    heightUp: number;
    depthDown: number;
}

function measureModifier(mod: ModifierNode): {
    slantLen: number;
    dx: number;
    dy: number;
    elbowLeft: number;
    rightExtend: number;
    depthDown: number;
} {
    const labelW = estimateTextWidth(mod.token.text, MOD_FONT_SIZE);
    const slantLen = Math.max(54, labelW + 18);
    const dx = slantLen * Math.SQRT1_2;
    const dy = slantLen * Math.SQRT1_2;

    let elbowLeft = 0;
    let rightExtend = dx + 10;
    let depthDown = dy + 10;

    if (mod.subModifiers.length > 0) {
        const sub = mod.subModifiers[0];
        const subLen = Math.max(46, estimateTextWidth(sub.token.text, MOD_FONT_SIZE) + 14);
        const subDx = subLen * Math.SQRT1_2;
        const subDy = subLen * Math.SQRT1_2;
        elbowLeft = 18;
        const midX = dx * 0.44 - elbowLeft + subDx;
        const midY = dy * 0.44 + subDy;
        rightExtend = Math.max(rightExtend, midX + 8);
        depthDown = Math.max(depthDown, midY + 10);
    }

    return { slantLen, dx, dy, elbowLeft, rightExtend, depthDown };
}

function measurePrepPhrase(pp: PrepPhraseNode): {
    stemLen: number;
    stemDx: number;
    stemDy: number;
    objFootprint: BoxFootprint;
    totalWidth: number;
    depthDown: number;
} {
    const prepW = estimateTextWidth(pp.preposition.text, MOD_FONT_SIZE);
    const stemLen = Math.max(56, prepW + 18);
    const stemDx = stemLen * Math.SQRT1_2;
    const stemDy = stemLen * Math.SQRT1_2;
    const objFootprint = measureNp(pp.object);
    return {
        stemLen,
        stemDx,
        stemDy,
        objFootprint,
        totalWidth: stemDx + objFootprint.width,
        depthDown: Math.max(stemDy + objFootprint.depthDown, stemDy + 16),
    };
}

function measureNp(np: NounPhraseBranch | CompoundNounPhrase): BoxFootprint {
    if (np.kind === 'np') {
        const headW = Math.max(54, estimateTextWidth(np.head.text, MAIN_FONT_SIZE) + 22);
        let maxRight = headW;
        let maxDown = 14;

        let modAttachX = 14;
        for (const mod of np.modifiers) {
            const m = measureModifier(mod);
            if (modAttachX < m.elbowLeft + 10) {
                modAttachX = m.elbowLeft + 10;
            }
            maxRight = Math.max(maxRight, modAttachX + m.rightExtend);
            maxDown = Math.max(maxDown, m.depthDown);
            modAttachX += MOD_STEP_X;
        }

        const ppAttachX = Math.max(18, Math.min(headW - 14, modAttachX + 4));
        let ppStackY = 0;
        for (const pp of np.prepPhrases) {
            const pm = measurePrepPhrase(pp);
            maxRight = Math.max(maxRight, ppAttachX + pm.totalWidth);
            maxDown = Math.max(maxDown, ppStackY + pm.depthDown);
            ppStackY += pm.depthDown + 10;
        }

        return {
            width: Math.max(headW, maxRight + 10),
            heightUp: 24,
            depthDown: maxDown,
        };
    }

    // Compound NP
    const itemBoxes = np.items.map(measureNp);
    const conjW = estimateTextWidth(np.conjunction.text, 12) + 18;
    const maxItemW = Math.max(...itemBoxes.map((b) => b.width), 60);
    let totalH = 0;
    for (let i = 0; i < itemBoxes.length; i++) {
        totalH += itemBoxes[i].heightUp + itemBoxes[i].depthDown;
        if (i < itemBoxes.length - 1) totalH += 22;
    }
    const halfH = totalH / 2;
    return {
        width: maxItemW + conjW + 34,
        heightUp: halfH + 6,
        depthDown: halfH + 6,
    };
}

function measureComplement(comp: ComplementSlot): BoxFootprint {
    if (comp.kind === 'direct-object' || comp.kind === 'predicate-nominative') {
        return measureNp(comp.target);
    }
    if ('kind' in comp.target && comp.target.kind === 'compound-adj') {
        const conjW = estimateTextWidth(comp.target.conjunction.text, 12) + 18;
        const itemWidths = comp.target.items.map((it) => Math.max(52, estimateTextWidth(it.token.text, MAIN_FONT_SIZE) + 22));
        const maxW = Math.max(...itemWidths, 60);
        const h = comp.target.items.length * 46;
        return { width: maxW + conjW + 32, heightUp: h / 2 + 8, depthDown: h / 2 + 8 };
    }
    const pa = comp.target as ModifierNode;
    const paW = Math.max(54, estimateTextWidth(pa.token.text, MAIN_FONT_SIZE) + 22);
    let maxRight = paW;
    let maxDown = 14;
    let subX = 16;
    for (const sm of pa.subModifiers) {
        const m = measureModifier(sm);
        maxRight = Math.max(maxRight, subX + m.rightExtend);
        maxDown = Math.max(maxDown, m.depthDown);
        subX += MOD_STEP_X;
    }
    return { width: Math.max(paW, maxRight + 8), heightUp: 24, depthDown: maxDown };
}

function measurePredicateBranch(pred: PredicateBranch): {
    verbWidth: number;
    compWidth: number;
    totalWidth: number;
    heightUp: number;
    depthDown: number;
} {
    const verbText = pred.verbs.map((v) => v.text).join(' ');
    let verbW = Math.max(60, estimateTextWidth(verbText, MAIN_FONT_SIZE) + 24);
    let maxDown = 16;

    let modAttachX = 14;
    for (const mod of pred.modifiers) {
        const m = measureModifier(mod);
        verbW = Math.max(verbW, modAttachX + m.rightExtend + 8);
        maxDown = Math.max(maxDown, m.depthDown);
        modAttachX += MOD_STEP_X;
    }

    let extraVertAfterMods = 0;
    if (pred.indirectObject) {
        const ioBox = measureNp(pred.indirectObject);
        const ioRight = Math.max(verbW * 0.45, 22) + 36 + ioBox.width;
        verbW = Math.max(verbW, ioRight + 10);
        const ioDown = 44 + ioBox.depthDown;
        maxDown = Math.max(maxDown, ioDown);
        extraVertAfterMods = ioDown + 12;
    }

    const ppAttachX = Math.max(18, Math.min(verbW - 14, modAttachX + 4));
    let ppStackY = extraVertAfterMods;
    for (const pp of pred.prepPhrases) {
        const pm = measurePrepPhrase(pp);
        verbW = Math.max(verbW, ppAttachX + pm.totalWidth + 10);
        maxDown = Math.max(maxDown, ppStackY + pm.depthDown);
        ppStackY += pm.depthDown + 12;
    }

    let compWidth = 0;
    let compUp = 24;
    if (pred.complement) {
        const cb = measureComplement(pred.complement);
        compWidth = cb.width + 18;
        compUp = Math.max(compUp, cb.heightUp);
        maxDown = Math.max(maxDown, cb.depthDown);
    }

    return {
        verbWidth: verbW,
        compWidth,
        totalWidth: verbW + compWidth,
        heightUp: compUp,
        depthDown: maxDown,
    };
}

function layoutClause(
    clause: ClauseNode,
    originX: number,
    baselineY: number,
    lines: DiagramLayoutLine[],
    labels: DiagramLayoutLabel[]
): { rightX: number; bottomY: number; verbAnchorX: number } {
    const drawModifierAt = (
        mod: ModifierNode,
        attachX: number,
        parentY: number,
        idSeed: string
    ) => {
        const m = measureModifier(mod);
        const x2 = attachX + m.dx;
        const y2 = parentY + m.dy;
        lines.push({
            id: `${idSeed}-line`,
            kind: 'modifier-slant',
            x1: attachX,
            y1: parentY,
            x2,
            y2,
            strokeWidth: 1.5,
            nodeId: mod.token.id,
        });
        const midX = (attachX + x2) / 2 + 7;
        const midY = (parentY + y2) / 2 - 7;
        labels.push({
            id: `${idSeed}-lbl`,
            nodeId: mod.token.id,
            text: mod.token.text,
            x: midX,
            y: midY,
            angleDeg: 45,
            anchor: 'middle',
            role: mod.token.role,
            pos: mod.token.pos,
        });

        if (mod.subModifiers.length > 0) {
            const sub = mod.subModifiers[0];
            const subLen = Math.max(46, estimateTextWidth(sub.token.text, MOD_FONT_SIZE) + 14);
            const subDx = subLen * Math.SQRT1_2;
            const subDy = subLen * Math.SQRT1_2;
            const jx = attachX + m.dx * 0.44;
            const jy = parentY + m.dy * 0.44;
            const ex = jx - 16;
            lines.push({
                id: `${idSeed}-elbow-h`,
                kind: 'sub-modifier-elbow',
                x1: jx,
                y1: jy,
                x2: ex,
                y2: jy,
                strokeWidth: 1.4,
                nodeId: sub.token.id,
            });
            lines.push({
                id: `${idSeed}-elbow-s`,
                kind: 'sub-modifier-elbow',
                x1: ex,
                y1: jy,
                x2: ex + subDx,
                y2: jy + subDy,
                strokeWidth: 1.4,
                nodeId: sub.token.id,
            });
            labels.push({
                id: `${idSeed}-sub-lbl`,
                nodeId: sub.token.id,
                text: sub.token.text,
                x: ex + subDx / 2 + 6,
                y: jy + subDy / 2 - 6,
                angleDeg: 45,
                anchor: 'middle',
                role: sub.token.role,
                pos: sub.token.pos,
            });
        }
    };

    const drawPrepPhraseAt = (
        pp: PrepPhraseNode,
        attachX: number,
        parentY: number,
        dropExtraY: number,
        idSeed: string
    ) => {
        const pm = measurePrepPhrase(pp);
        const kneeX = attachX + pm.stemDx;
        const kneeY = parentY + pm.stemDy + dropExtraY;

        lines.push({
            id: `${idSeed}-stem`,
            kind: 'prep-slant',
            x1: attachX,
            y1: parentY,
            x2: kneeX,
            y2: kneeY,
            strokeWidth: 1.5,
            nodeId: pp.preposition.id,
        });
        labels.push({
            id: `${idSeed}-prep-lbl`,
            nodeId: pp.preposition.id,
            text: pp.preposition.text,
            x: (attachX + kneeX) / 2 + 7,
            y: (parentY + kneeY) / 2 - 7,
            angleDeg: 45,
            anchor: 'middle',
            role: pp.preposition.role,
            pos: pp.preposition.pos,
        });

        drawNpAt(pp.object, kneeX, kneeY, pm.objFootprint.width, `${idSeed}-obj`, 'prep-object-line');
    };

    const drawNpAt = (
        np: NounPhraseBranch | CompoundNounPhrase,
        slotStartX: number,
        slotY: number,
        slotWidth: number,
        idSeed: string,
        lineKind: 'baseline' | 'prep-object-line' | 'io-line' = 'baseline'
    ) => {
        if (np.kind === 'np') {
            lines.push({
                id: `${idSeed}-line`,
                kind: lineKind,
                x1: slotStartX,
                y1: slotY,
                x2: slotStartX + slotWidth,
                y2: slotY,
                strokeWidth: lineKind === 'baseline' ? 2 : 1.6,
                nodeId: np.head.id,
            });
            labels.push({
                id: `${idSeed}-head`,
                nodeId: np.head.id,
                text: np.head.text,
                x: slotStartX + slotWidth / 2,
                y: slotY - 9,
                anchor: 'middle',
                role: np.head.role,
                pos: np.head.pos,
                isImplied: np.head.isImplied,
            });

            let modX = slotStartX + 14;
            np.modifiers.forEach((mod, mIdx) => {
                const m = measureModifier(mod);
                if (modX - slotStartX < m.elbowLeft + 10) {
                    modX = slotStartX + m.elbowLeft + 10;
                }
                drawModifierAt(mod, modX, slotY, `${idSeed}-m${mIdx}`);
                modX += MOD_STEP_X;
            });

            const ppStartX = Math.max(slotStartX + 18, Math.min(slotStartX + slotWidth - 20, modX + 4));
            let dropExtraY = 0;
            np.prepPhrases.forEach((pp, pIdx) => {
                const pm = measurePrepPhrase(pp);
                drawPrepPhraseAt(pp, ppStartX, slotY, dropExtraY, `${idSeed}-pp${pIdx}`);
                dropExtraY += pm.depthDown + 10;
            });
            return;
        }

        // Compound NP with parallel shelves + fork
        const itemBoxes = np.items.map(measureNp);
        const forkInX = slotStartX + 18;
        const shelfStartX = slotStartX + 34;
        const shelfW = Math.max(...itemBoxes.map((b) => b.width), 60);
        const shelfEndX = shelfStartX + shelfW;

        // Compute Y center offsets around slotY
        const itemYs: number[] = [];
        let accY = 0;
        for (let i = 0; i < itemBoxes.length; i++) {
            accY += itemBoxes[i].heightUp;
            itemYs.push(accY);
            accY += itemBoxes[i].depthDown + (i < itemBoxes.length - 1 ? 22 : 0);
        }
        const midTotal = accY / 2;
        const absYs = itemYs.map((y) => slotY + (y - midTotal));

        // Left entry stub + fork
        lines.push({
            id: `${idSeed}-entry`,
            kind: 'baseline',
            x1: slotStartX,
            y1: slotY,
            x2: forkInX,
            y2: slotY,
            strokeWidth: 2,
            nodeId: np.conjunction.id,
        });

        np.items.forEach((item, idx) => {
            const iy = absYs[idx];
            lines.push({
                id: `${idSeed}-forkL-${idx}`,
                kind: 'compound-fork',
                x1: forkInX,
                y1: slotY,
                x2: shelfStartX,
                y2: iy,
                strokeWidth: 1.8,
                nodeId: np.conjunction.id,
            });
            drawNpAt(item, shelfStartX, iy, shelfW, `${idSeed}-item${idx}`, 'baseline');
            lines.push({
                id: `${idSeed}-forkR-${idx}`,
                kind: 'compound-fork',
                x1: shelfEndX,
                y1: iy,
                x2: slotStartX + slotWidth,
                y2: slotY,
                strokeWidth: 1.8,
                nodeId: np.conjunction.id,
            });
        });

        // Vertical dashed conjunction line between first and last shelf
        const conjX = shelfStartX + 10;
        lines.push({
            id: `${idSeed}-cc-dash`,
            kind: 'conjunction-dashed',
            x1: conjX,
            y1: absYs[0],
            x2: conjX,
            y2: absYs[absYs.length - 1],
            dashed: true,
            strokeWidth: 1.5,
            nodeId: np.conjunction.id,
        });
        labels.push({
            id: `${idSeed}-cc-lbl`,
            nodeId: np.conjunction.id,
            text: np.conjunction.text,
            x: conjX + 8,
            y: (absYs[0] + absYs[absYs.length - 1]) / 2 + 4,
            anchor: 'start',
            role: np.conjunction.role,
            pos: np.conjunction.pos,
        });
    };

    // Floating platform for expletive or interjection
    let floatX = originX;
    if (clause.interjection) {
        const w = Math.max(46, estimateTextWidth(clause.interjection.text, MOD_FONT_SIZE) + 18);
        lines.push({
            id: `${clause.id}-intj-line`,
            kind: 'floating-platform',
            x1: floatX,
            y1: baselineY - 46,
            x2: floatX + w,
            y2: baselineY - 46,
            strokeWidth: 1.6,
            nodeId: clause.interjection.id,
        });
        labels.push({
            id: `${clause.id}-intj-lbl`,
            nodeId: clause.interjection.id,
            text: clause.interjection.text,
            x: floatX + w / 2,
            y: baselineY - 54,
            anchor: 'middle',
            role: clause.interjection.role,
            pos: clause.interjection.pos,
        });
        floatX += w + 12;
    }
    if (clause.expletive) {
        const w = Math.max(54, estimateTextWidth(clause.expletive.text, MOD_FONT_SIZE) + 20);
        lines.push({
            id: `${clause.id}-exp-line`,
            kind: 'floating-platform',
            x1: floatX,
            y1: baselineY - 46,
            x2: floatX + w,
            y2: baselineY - 46,
            strokeWidth: 1.6,
            nodeId: clause.expletive.id,
        });
        labels.push({
            id: `${clause.id}-exp-lbl`,
            nodeId: clause.expletive.id,
            text: clause.expletive.text,
            x: floatX + w / 2,
            y: baselineY - 54,
            anchor: 'middle',
            role: clause.expletive.role,
            pos: clause.expletive.pos,
        });
    }

    // Subject slot
    const subjBox = measureNp(clause.subject);
    const subjStartX = originX;
    const subjEndX = subjStartX + subjBox.width;
    drawNpAt(clause.subject, subjStartX, baselineY, subjBox.width, `${clause.id}-subj`, 'baseline');

    // Subject | Verb bisecting divider
    const dividerX = subjEndX;
    const svTopY =
        clause.subject.kind === 'compound-np'
            ? baselineY - Math.max(26, subjBox.heightUp + 4)
            : baselineY - 26;
    const svBotY =
        clause.subject.kind === 'compound-np'
            ? baselineY + Math.max(24, subjBox.depthDown + 4)
            : baselineY + 24;

    lines.push({
        id: `${clause.id}-sv-div`,
        kind: 'subject-verb-divider',
        x1: dividerX,
        y1: svTopY,
        x2: dividerX,
        y2: svBotY,
        strokeWidth: 2.2,
    });

    const drawPredicateBranchAt = (
        pred: PredicateBranch,
        pStartX: number,
        pY: number,
        pId: string
    ): { endX: number; bottomY: number; verbCenterX: number } => {
        const pm = measurePredicateBranch(pred);
        const verbEndX = pStartX + pm.verbWidth;
        const verbText = pred.verbs.map((v) => v.text).join(' ');
        const primaryVerbId = pred.verbs[pred.verbs.length - 1]?.id;

        // Verb baseline
        lines.push({
            id: `${pId}-vline`,
            kind: 'baseline',
            x1: pStartX,
            y1: pY,
            x2: verbEndX,
            y2: pY,
            strokeWidth: 2,
            nodeId: primaryVerbId,
        });
        if (verbText) {
            labels.push({
                id: `${pId}-vlbl`,
                nodeId: primaryVerbId ?? pId,
                text: verbText,
                x: pStartX + pm.verbWidth / 2,
                y: pY - 9,
                anchor: 'middle',
                role: pred.verbs[pred.verbs.length - 1].role,
                pos: pred.verbs[pred.verbs.length - 1].pos,
            });
        }

        // Verb modifiers
        let modX = pStartX + 14;
        pred.modifiers.forEach((mod, mIdx) => {
            drawModifierAt(mod, modX, pY, `${pId}-vm${mIdx}`);
            modX += MOD_STEP_X;
        });

        // Indirect Object shelf
        let dropExtraY = 0;
        if (pred.indirectObject) {
            const ioBox = measureNp(pred.indirectObject);
            const ioAttachX = Math.max(pStartX + 20, pStartX + pm.verbWidth * 0.42);
            const ioKneeX = ioAttachX + 26;
            const ioKneeY = pY + 42;
            lines.push({
                id: `${pId}-io-stem`,
                kind: 'io-slant',
                x1: ioAttachX,
                y1: pY,
                x2: ioKneeX,
                y2: ioKneeY,
                strokeWidth: 1.5,
            });
            labels.push({
                id: `${pId}-io-x`,
                nodeId:
                    pred.indirectObject.kind === 'np'
                        ? pred.indirectObject.head.id
                        : pred.indirectObject.items[0]?.head.id ?? pred.indirectObject.id,
                text: '(x)',
                x: (ioAttachX + ioKneeX) / 2 + 8,
                y: (pY + ioKneeY) / 2 - 4,
                anchor: 'start',
                role: 'indirect-object',
                pos: 'IN',
                isImplied: true,
            });
            drawNpAt(pred.indirectObject, ioKneeX, ioKneeY, ioBox.width, `${pId}-io`, 'io-line');
            dropExtraY = 42 + ioBox.depthDown + 8;
        }

        // Verb prepositional phrases
        const ppAttachX = Math.max(pStartX + 18, Math.min(verbEndX - 18, modX + 4));
        pred.prepPhrases.forEach((pp, pIdx) => {
            const ppM = measurePrepPhrase(pp);
            drawPrepPhraseAt(pp, ppAttachX, pY, dropExtraY, `${pId}-pp${pIdx}`);
            dropExtraY += ppM.depthDown + 10;
        });

        // Complement
        let finalEndX = verbEndX;
        if (pred.complement) {
            const comp = pred.complement;
            const compBox = measureComplement(comp);
            const compStartX = verbEndX;

            if (comp.kind === 'direct-object') {
                lines.push({
                    id: `${pId}-do-div`,
                    kind: 'direct-object-divider',
                    x1: compStartX,
                    y1: pY - 24,
                    x2: compStartX,
                    y2: pY,
                    strokeWidth: 2,
                });
                drawNpAt(comp.target, compStartX, pY, compBox.width, `${pId}-do`, 'baseline');
                finalEndX = compStartX + compBox.width;
            } else if (comp.kind === 'predicate-nominative') {
                lines.push({
                    id: `${pId}-pn-slant`,
                    kind: 'predicate-complement-slant',
                    x1: compStartX - 10,
                    y1: pY - 24,
                    x2: compStartX + 2,
                    y2: pY,
                    strokeWidth: 2,
                });
                drawNpAt(comp.target, compStartX + 2, pY, compBox.width, `${pId}-pn`, 'baseline');
                finalEndX = compStartX + 2 + compBox.width;
            } else if (comp.kind === 'predicate-adjective') {
                lines.push({
                    id: `${pId}-pa-slant`,
                    kind: 'predicate-complement-slant',
                    x1: compStartX - 10,
                    y1: pY - 24,
                    x2: compStartX + 2,
                    y2: pY,
                    strokeWidth: 2,
                });
                const paBaseStart = compStartX + 2;
                if ('kind' in comp.target && comp.target.kind === 'compound-adj') {
                    const items = comp.target.items;
                    const forkInX = paBaseStart + 14;
                    const shelfStartX = paBaseStart + 28;
                    const shelfW = compBox.width - 28;
                    const spacing = 46;
                    const topY = pY - ((items.length - 1) * spacing) / 2;

                    lines.push({
                        id: `${pId}-pa-stub`,
                        kind: 'baseline',
                        x1: paBaseStart,
                        y1: pY,
                        x2: forkInX,
                        y2: pY,
                        strokeWidth: 2,
                    });
                    items.forEach((item, idx) => {
                        const iy = topY + idx * spacing;
                        lines.push({
                            id: `${pId}-pa-fork-${idx}`,
                            kind: 'compound-fork',
                            x1: forkInX,
                            y1: pY,
                            x2: shelfStartX,
                            y2: iy,
                            strokeWidth: 1.8,
                        });
                        lines.push({
                            id: `${pId}-pa-shelf-${idx}`,
                            kind: 'baseline',
                            x1: shelfStartX,
                            y1: iy,
                            x2: shelfStartX + shelfW,
                            y2: iy,
                            strokeWidth: 2,
                            nodeId: item.token.id,
                        });
                        labels.push({
                            id: `${pId}-pa-lbl-${idx}`,
                            nodeId: item.token.id,
                            text: item.token.text,
                            x: shelfStartX + shelfW / 2,
                            y: iy - 9,
                            anchor: 'middle',
                            role: item.token.role,
                            pos: item.token.pos,
                        });
                        let smX = shelfStartX + 14;
                        item.subModifiers.forEach((sm, sIdx) => {
                            drawModifierAt(sm, smX, iy, `${pId}-pa-sm-${idx}-${sIdx}`);
                            smX += MOD_STEP_X;
                        });
                    });
                    const conjX = shelfStartX + 10;
                    lines.push({
                        id: `${pId}-pa-cc`,
                        kind: 'conjunction-dashed',
                        x1: conjX,
                        y1: topY,
                        x2: conjX,
                        y2: topY + (items.length - 1) * spacing,
                        dashed: true,
                        strokeWidth: 1.5,
                        nodeId: comp.target.conjunction.id,
                    });
                    labels.push({
                        id: `${pId}-pa-cc-lbl`,
                        nodeId: comp.target.conjunction.id,
                        text: comp.target.conjunction.text,
                        x: conjX + 8,
                        y: pY + 4,
                        anchor: 'start',
                        role: comp.target.conjunction.role,
                        pos: comp.target.conjunction.pos,
                    });
                    finalEndX = shelfStartX + shelfW;
                } else {
                    const paNode = comp.target as ModifierNode;
                    lines.push({
                        id: `${pId}-pa-line`,
                        kind: 'baseline',
                        x1: paBaseStart,
                        y1: pY,
                        x2: paBaseStart + compBox.width,
                        y2: pY,
                        strokeWidth: 2,
                        nodeId: paNode.token.id,
                    });
                    labels.push({
                        id: `${pId}-pa-lbl`,
                        nodeId: paNode.token.id,
                        text: paNode.token.text,
                        x: paBaseStart + compBox.width / 2,
                        y: pY - 9,
                        anchor: 'middle',
                        role: paNode.token.role,
                        pos: paNode.token.pos,
                    });
                    let smX = paBaseStart + 16;
                    paNode.subModifiers.forEach((sm, sIdx) => {
                        drawModifierAt(sm, smX, pY, `${pId}-pa-sm-${sIdx}`);
                        smX += MOD_STEP_X;
                    });
                    finalEndX = paBaseStart + compBox.width;
                }
            }
        }

        return {
            endX: finalEndX,
            bottomY: pY + pm.depthDown,
            verbCenterX: pStartX + pm.verbWidth / 2,
        };
    };

    if ('kind' in clause.predicate && clause.predicate.kind === 'compound-predicate') {
        const cp = clause.predicate;
        const bMeasures = cp.branches.map(measurePredicateBranch);
        const forkInX = dividerX + 18;
        const shelfStartX = dividerX + 36;

        const branchYs: number[] = [];
        let accY = 0;
        for (let i = 0; i < bMeasures.length; i++) {
            accY += bMeasures[i].heightUp;
            branchYs.push(accY);
            accY += bMeasures[i].depthDown + (i < bMeasures.length - 1 ? 26 : 0);
        }
        const midTotal = accY / 2;
        const absYs = branchYs.map((y) => baselineY + (y - midTotal));

        lines.push({
            id: `${clause.id}-cpred-entry`,
            kind: 'baseline',
            x1: dividerX,
            y1: baselineY,
            x2: forkInX,
            y2: baselineY,
            strokeWidth: 2,
        });

        let maxRightX = shelfStartX;
        let maxBottomY = baselineY + subjBox.depthDown;

        cp.branches.forEach((br, idx) => {
            const by = absYs[idx];
            lines.push({
                id: `${clause.id}-cpred-fork-${idx}`,
                kind: 'compound-fork',
                x1: forkInX,
                y1: baselineY,
                x2: shelfStartX,
                y2: by,
                strokeWidth: 1.8,
            });
            const res = drawPredicateBranchAt(br, shelfStartX, by, `${clause.id}-br${idx}`);
            maxRightX = Math.max(maxRightX, res.endX);
            maxBottomY = Math.max(maxBottomY, res.bottomY);
        });

        const conjX = shelfStartX + 10;
        lines.push({
            id: `${clause.id}-cpred-cc`,
            kind: 'conjunction-dashed',
            x1: conjX,
            y1: absYs[0],
            x2: conjX,
            y2: absYs[absYs.length - 1],
            dashed: true,
            strokeWidth: 1.5,
            nodeId: cp.conjunction.id,
        });
        labels.push({
            id: `${clause.id}-cpred-cc-lbl`,
            nodeId: cp.conjunction.id,
            text: cp.conjunction.text,
            x: conjX + 8,
            y: (absYs[0] + absYs[absYs.length - 1]) / 2 + 4,
            anchor: 'start',
            role: cp.conjunction.role,
            pos: cp.conjunction.pos,
        });

        return {
            rightX: maxRightX,
            bottomY: maxBottomY,
            verbAnchorX: shelfStartX + 24,
        };
    }

    const res = drawPredicateBranchAt(clause.predicate as PredicateBranch, dividerX, baselineY, `${clause.id}-pred`);
    return {
        rightX: res.endX,
        bottomY: Math.max(baselineY + subjBox.depthDown, res.bottomY),
        verbAnchorX: res.verbCenterX,
    };
}

// ── Standalone SVG Markup Serializer ──────────────────────────────────────────

function stripInvalidXmlChars(value: string): string {
    let out = '';
    for (let i = 0; i < value.length; i += 1) {
        const code = value.charCodeAt(i);
        if (
            (code >= 0x0000 && code <= 0x0008) ||
            code === 0x000b ||
            code === 0x000c ||
            (code >= 0x000e && code <= 0x001f) ||
            code === 0x007f ||
            code === 0xfffe ||
            code === 0xffff
        ) {
            continue;
        }
        if (code >= 0xd800 && code <= 0xdbff) {
            const next = i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
            if (next >= 0xdc00 && next <= 0xdfff) {
                out += value[i] + value[i + 1];
                i += 1;
            }
            continue;
        }
        if (code >= 0xdc00 && code <= 0xdfff) {
            continue;
        }
        out += value[i];
    }
    return out;
}

function escapeXml(value: string): string {
    return stripInvalidXmlChars(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function buildSvgMarkup(
    sentence: string,
    width: number,
    height: number,
    lines: DiagramLayoutLine[],
    labels: DiagramLayoutLabel[]
): string {
    const lineEls = lines
        .map((ln) => {
            const stroke = ln.dashed ? '#5E626B' : '#101114';
            const sw = ln.strokeWidth ?? 1.8;
            const dashAttr = ln.dashed ? ' stroke-dasharray="4 4"' : '';
            return `<line x1="${ln.x1.toFixed(1)}" y1="${ln.y1.toFixed(1)}" x2="${ln.x2.toFixed(1)}" y2="${ln.y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dashAttr} />`;
        })
        .join('\n    ');

    const labelEls = labels
        .map((lbl) => {
            const isModifier =
                lbl.role === 'adjective' ||
                lbl.role === 'determiner' ||
                lbl.role === 'adverb' ||
                lbl.role === 'adverb-of-modifier' ||
                lbl.role === 'preposition';
            const isConj =
                lbl.role === 'conjunction' || lbl.role === 'subordinating-conjunction';
            const fill = isConj ? '#3B5BDB' : isModifier ? '#2B2D33' : '#101114';
            const fontSize = isConj ? 12 : isModifier ? 13 : 15;
            const fontWeight = isModifier || isConj ? 500 : 600;
            const fontStyle = lbl.isImplied ? ' font-style="italic"' : '';
            const transform = lbl.angleDeg
                ? ` transform="rotate(${lbl.angleDeg} ${lbl.x.toFixed(1)} ${lbl.y.toFixed(1)})"`
                : '';
            return `<text x="${lbl.x.toFixed(1)}" y="${lbl.y.toFixed(1)}" text-anchor="${lbl.anchor}" fill="${fill}" font-size="${fontSize}" font-weight="${fontWeight}"${fontStyle}${transform}>${escapeXml(lbl.text)}</text>`;
        })
        .join('\n    ');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Reed-Kellogg sentence diagram: ${escapeXml(sentence)}">
  <rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="#FFFFFF" />
  <style>
    text { font-family: "Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, sans-serif; }
  </style>
  <g class="rk-lines">
    ${lineEls}
  </g>
  <g class="rk-labels">
    ${labelEls}
  </g>
</svg>`;
}

// ── Public Entrypoint ─────────────────────────────────────────────────────────

function collectClauseTokens(clause: ClauseNode, out: DiagramToken[]): void {
    const pushNp = (np: NounPhraseBranch | CompoundNounPhrase) => {
        if (np.kind === 'np') {
            for (const m of np.modifiers) {
                for (const sm of m.subModifiers) out.push(sm.token);
                out.push(m.token);
            }
            out.push(np.head);
            for (const pp of np.prepPhrases) {
                out.push(pp.preposition);
                pushNp(pp.object);
            }
        } else {
            for (let i = 0; i < np.items.length; i++) {
                pushNp(np.items[i]);
                if (i === 0) out.push(np.conjunction);
            }
        }
    };

    const pushPred = (pred: PredicateBranch) => {
        for (const v of pred.verbs) out.push(v);
        for (const m of pred.modifiers) {
            for (const sm of m.subModifiers) out.push(sm.token);
            out.push(m.token);
        }
        if (pred.indirectObject) pushNp(pred.indirectObject);
        if (pred.complement) {
            if (compIsTargetNp(pred.complement)) {
                pushNp(pred.complement.target);
            } else {
                const paT = pred.complement.target;
                if ('kind' in paT && paT.kind === 'compound-adj') {
                    paT.items.forEach((it, idx) => {
                        for (const sm of it.subModifiers) out.push(sm.token);
                        out.push(it.token);
                        if (idx === 0) out.push(paT.conjunction);
                    });
                } else {
                    const modNode = paT as ModifierNode;
                    for (const sm of modNode.subModifiers) out.push(sm.token);
                    out.push(modNode.token);
                }
            }
        }
        for (const pp of pred.prepPhrases) {
            out.push(pp.preposition);
            pushNp(pp.object);
        }
    };

    if (clause.interjection) out.push(clause.interjection);
    if (clause.expletive) out.push(clause.expletive);
    pushNp(clause.subject);
    if ('kind' in clause.predicate && clause.predicate.kind === 'compound-predicate') {
        const compPred = clause.predicate;
        compPred.branches.forEach((b, idx) => {
            pushPred(b);
            if (idx === 0) out.push(compPred.conjunction);
        });
    } else {
        pushPred(clause.predicate as PredicateBranch);
    }
}

function compIsTargetNp(
    comp: ComplementSlot
): comp is
    | { kind: 'direct-object'; target: NounPhraseBranch | CompoundNounPhrase }
    | { kind: 'predicate-nominative'; target: NounPhraseBranch | CompoundNounPhrase } {
    return comp.kind === 'direct-object' || comp.kind === 'predicate-nominative';
}

function measureClauseFootprint(cl: ClauseNode): { heightUp: number; depthDown: number } {
    const subjBox = measureNp(cl.subject);
    let predUp = 24;
    let predDown = 24;

    if ('kind' in cl.predicate && cl.predicate.kind === 'compound-predicate') {
        const bMeasures = cl.predicate.branches.map(measurePredicateBranch);
        let accY = 0;
        for (let i = 0; i < bMeasures.length; i++) {
            accY += bMeasures[i].heightUp + bMeasures[i].depthDown + (i < bMeasures.length - 1 ? 26 : 0);
        }
        predUp = accY / 2 + 8;
        predDown = accY / 2 + 8;
    } else {
        const pm = measurePredicateBranch(cl.predicate as PredicateBranch);
        predUp = pm.heightUp;
        predDown = pm.depthDown;
    }

    const floatUp = cl.expletive || cl.interjection ? 74 : 0;
    const svTopOffset = cl.subject.kind === 'compound-np' ? Math.max(26, subjBox.heightUp + 4) : 26;

    return {
        heightUp: Math.max(26, subjBox.heightUp + 10, predUp + 10, svTopOffset + 10, floatUp),
        depthDown: Math.max(24, subjBox.depthDown + 10, predDown + 10),
    };
}

function sliceHasClauseVerb(slice: TaggedWord[]): boolean {
    if (slice.length === 0) return false;
    if (findVerbIndexInClause(slice, 0, slice.length) !== -1) return true;
    const w0 = slice[0].raw.lower;
    if (
        (slice[0].pos === 'VB' && COMMON_BASE_VERBS.has(w0)) ||
        (AMBIGUOUS_BASE_PAST_VERBS.has(w0) &&
            (slice.length === 1 || findVerbIndexInClause(slice, 1, slice.length) === -1))
    ) {
        return true;
    }
    return false;
}

function disambiguatePosTags(tagged: TaggedWord[], mood: ClauseNode['sentenceMood']): void {
    for (let i = 0; i < tagged.length; i++) {
        const w = tagged[i];
        const lower = w.raw.lower;

        // Pass 2a: Disambiguate Wh-adverbs ("where"/"when"/"why"/"how") as WRB in interrogatives
        if (
            (i === 0 || (i === 1 && tagged[0].pos === 'UH')) &&
            WH_ADVERBS.has(lower) &&
            (mood === 'interrogative' ||
                (i + 1 < tagged.length && (isFiniteAuxWord(tagged[i + 1].raw.lower) || tagged[i + 1].pos === 'MD')))
        ) {
            w.pos = 'WRB';
            w.explanation = `${POS_LABELS.WRB}.`;
            continue;
        }

        // Pass 2b: Disambiguate "that" after a noun/pronoun when introducing a relative clause as WDT
        if (
            i > 0 &&
            i + 1 < tagged.length &&
            lower === 'that' &&
            w.pos === 'DT' &&
            (tagged[i - 1].pos === 'NN' ||
                tagged[i - 1].pos === 'NNS' ||
                tagged[i - 1].pos === 'NNP' ||
                tagged[i - 1].pos === 'PRP')
        ) {
            const nextW = tagged[i + 1];
            const nextIsRelVerb =
                canBeVerb(nextW.raw, nextW.pos) &&
                (!COMMON_NOUNS.has(nextW.raw.lower) || nextW.pos === 'VBZ' || nextW.pos === 'VBD');
            let hasObjectRelClause = false;
            if (!nextIsRelVerb) {
                let stopAt = tagged.length;
                for (let k = i + 1; k < tagged.length; k++) {
                    if (
                        tagged[k].pos === 'CC' ||
                        tagged[k].pos === 'SCONJ' ||
                        tagged[k].raw.hasTrailingSemicolon
                    ) {
                        stopAt = k;
                        break;
                    }
                }
                hasObjectRelClause = findVerbIndexInClause(tagged, i + 1, stopAt) !== -1;
            }
            if (nextIsRelVerb || hasObjectRelClause) {
                w.pos = 'WDT';
                w.explanation = `${POS_LABELS.WDT}.`;
            }
        }
    }
}

export function diagramSentence(rawInput: string): SentenceDiagramResult {
    const cleanedControl = stripInvalidXmlChars(rawInput);
    const collapsed = cleanedControl.trim().replace(/\s+/g, ' ');
    if (!collapsed || !/[a-zA-Z0-9]/.test(collapsed)) {
        return {
            ok: false,
            error: 'Enter an English sentence with at least a subject or verb to generate a Reed-Kellogg diagram.',
        };
    }

    const warnings: string[] = [];
    let working = collapsed;
    if (working.length > MAX_SENTENCE_CHARS) {
        working = working.slice(0, MAX_SENTENCE_CHARS).trim();
        warnings.push(`Sentence exceeded ${MAX_SENTENCE_CHARS} characters and was truncated for diagramming.`);
    }

    // Multi-sentence check
    const sentenceParts = working.split(/(?<=[.!?])\s+/).filter((s) => /[a-zA-Z0-9]/.test(s));
    const firstSentence = sentenceParts.length > 0 ? sentenceParts[0] : working;
    if (sentenceParts.length > 1) {
        warnings.push('Multiple sentences detected. Showing the Reed-Kellogg diagram for the first sentence.');
    }

    const { tokens: rawTokens, mood } = tokenizeSentence(firstSentence);
    if (rawTokens.length === 0) {
        return {
            ok: false,
            error: 'No valid words were found to diagram.',
        };
    }

    let clippedTokens = rawTokens;
    if (rawTokens.length > MAX_TOKENS) {
        clippedTokens = rawTokens.slice(0, MAX_TOKENS);
        warnings.push(`Sentence exceeded ${MAX_TOKENS} tokens and was truncated.`);
    }

    const tagged = clippedTokens.map((rt, idx) => makeTaggedWord(idx, rt, guessInitialPos(rt)));
    disambiguatePosTags(tagged, mood);

    // Split into clauses on subordinating conjunctions, ", and/but/or/so" / ";", or WP/WDT relative clauses
    const clauseSlices: {
        words: TaggedWord[];
        type: ClauseNode['clauseType'];
        connectorToken?: TaggedWord;
        connectorKind?: 'coordinating' | 'subordinating' | 'relative';
        attachToNodeId?: string;
    }[] = [];

    let sliceStart = 0;

    // Sentence-initial subordinate clause ("When she arrived, the class started.")
    if (tagged.length >= 4 && tagged[0].pos === 'SCONJ') {
        for (let k = 1; k < tagged.length - 1; k++) {
            if (tagged[k].raw.hasTrailingComma) {
                const subSlice = tagged.slice(1, k + 1);
                const mainSlice = tagged.slice(k + 1);
                if (
                    subSlice.length >= 2 &&
                    mainSlice.length >= 2 &&
                    sliceHasClauseVerb(subSlice) &&
                    sliceHasClauseVerb(mainSlice)
                ) {
                    const sconj = tagged[0];
                    sconj.role = 'subordinating-conjunction';
                    sconj.explanation = `"${sconj.raw.text}" is a subordinating conjunction connecting the dependent clause along a dashed line.`;
                    clauseSlices.push({
                        words: mainSlice,
                        type: 'main',
                    });
                    clauseSlices.push({
                        words: subSlice,
                        type: 'subordinate',
                        connectorToken: sconj,
                        connectorKind: 'subordinating',
                    });
                    sliceStart = tagged.length;
                }
                break;
            }
        }
    }

    for (let i = 1; sliceStart < tagged.length && i < tagged.length - 1; i++) {
        const w = tagged[i];
        const prev = tagged[i - 1];

        // Relative clause ("The student who studied passed the exam.", "The book that Maya read was interesting.")
        if (
            (w.pos === 'WP' || w.pos === 'WDT') &&
            (prev.pos === 'NN' || prev.pos === 'NNS' || prev.pos === 'NNP' || prev.pos === 'PRP') &&
            sliceStart === 0
        ) {
            const relVerbOffset = canBeVerb(tagged[i + 1].raw, tagged[i + 1].pos)
                ? i + 1
                : findVerbIndexInClause(tagged, i, tagged.length);
            if (relVerbOffset !== -1) {
                const leftHasVerb = findVerbIndexInClause(tagged, 0, i) !== -1;
                let relEnd = tagged.length;
                if (!leftHasVerb) {
                    // Embedded subject-modifying relative clause: scan after relVerbOffset for the main clause verb
                    for (let k = relVerbOffset + 1; k < tagged.length; k++) {
                        const kw = tagged[k];
                        const prevKw = tagged[k - 1];
                        const isAuxContinuation =
                            (kw.raw.lower === 'been' || kw.raw.lower === 'be' || kw.raw.lower === 'being') &&
                            isFiniteAuxWord(prevKw.raw.lower);
                        if (
                            !isAuxContinuation &&
                            canBeVerb(kw.raw, kw.pos) &&
                            prevKw.pos !== 'DT' &&
                            prevKw.pos !== 'PRP$' &&
                            prevKw.pos !== 'JJ' &&
                            prevKw.pos !== 'CC' &&
                            kw.pos !== 'VBG' &&
                            kw.pos !== 'VBN' &&
                            (!COMMON_NOUNS.has(kw.raw.lower) || kw.pos === 'VBZ' || kw.pos === 'VBD')
                        ) {
                            relEnd = k;
                            break;
                        }
                    }
                }
                const mainWords =
                    relEnd < tagged.length
                        ? tagged.slice(0, i).concat(tagged.slice(relEnd))
                        : tagged.slice(0, i);
                const relWords = tagged.slice(i, relEnd);
                if (mainWords.length >= 2 && relWords.length >= 2 && sliceHasClauseVerb(mainWords)) {
                    clauseSlices.push({
                        words: mainWords,
                        type: 'main',
                    });
                    clauseSlices.push({
                        words: relWords,
                        type: 'relative',
                        connectorToken: w,
                        connectorKind: 'relative',
                        attachToNodeId: prev.id,
                    });
                    sliceStart = tagged.length;
                    break;
                }
            }
        }

        if (w.pos === 'SCONJ') {
            const rightSlice = tagged.slice(i + 1);
            if (rightSlice.length >= 2 && findVerbIndexInClause(rightSlice, 0, rightSlice.length) !== -1) {
                clauseSlices.push({
                    words: tagged.slice(sliceStart, i),
                    type: clauseSlices.length === 0 ? 'main' : 'subordinate',
                });
                w.role = 'subordinating-conjunction';
                w.explanation = `"${w.raw.text}" is a subordinating conjunction connecting the dependent clause along a dashed line.`;
                clauseSlices.push({
                    words: rightSlice,
                    type: 'subordinate',
                    connectorToken: w,
                    connectorKind: 'subordinating',
                });
                sliceStart = tagged.length;
                break;
            }
        }
        if ((w.pos === 'CC' && prev.raw.hasTrailingComma) || prev.raw.hasTrailingSemicolon) {
            const leftSlice = tagged.slice(sliceStart, i);
            const rightStart = prev.raw.hasTrailingSemicolon && w.pos !== 'CC' ? i : i + 1;
            const rightSlice = tagged.slice(rightStart);
            const rightVerbIdx =
                rightSlice.length >= 2 ? findVerbIndexInClause(rightSlice, 0, rightSlice.length) : -1;
            const rightHasSubject =
                rightVerbIdx > 0 &&
                rightSlice
                    .slice(0, rightVerbIdx)
                    .some(
                        (t) =>
                            t.pos === 'NN' ||
                            t.pos === 'NNS' ||
                            t.pos === 'NNP' ||
                            t.pos === 'PRP' ||
                            t.pos === 'CD' ||
                            t.pos === 'WP' ||
                            t.pos === 'EX'
                    );
            if (sliceHasClauseVerb(leftSlice) && rightVerbIdx !== -1 && rightHasSubject) {
                clauseSlices.push({
                    words: leftSlice,
                    type: 'main',
                });
                if (w.pos === 'CC') {
                    w.role = 'conjunction';
                    w.explanation = `"${w.raw.text}" joins two independent clauses along a stepped dashed line.`;
                }
                clauseSlices.push({
                    words: rightSlice,
                    type: 'coordinated',
                    connectorToken: w.pos === 'CC' ? w : undefined,
                    connectorKind: 'coordinating',
                });
                sliceStart = tagged.length;
                break;
            }
        }
    }

    if (sliceStart < tagged.length) {
        clauseSlices.push({
            words: tagged.slice(sliceStart),
            type: clauseSlices.length === 0 ? 'main' : 'coordinated',
        });
    }

    const clauses: ClauseNode[] = [];
    for (let cIdx = 0; cIdx < clauseSlices.length; cIdx++) {
        const sl = clauseSlices[cIdx];
        const connector: ClauseNode['connector'] | undefined =
            cIdx > 0 && sl.connectorKind
                ? {
                      kind: sl.connectorKind,
                      token: sl.connectorToken ? toDiagramToken(sl.connectorToken) : undefined,
                      attachToNodeId: sl.attachToNodeId ?? clauses[0].id,
                  }
                : undefined;
        const parsedClause = parseSingleClause(
            sl.words,
            `clause-${cIdx}`,
            sl.type,
            cIdx === 0 ? mood : 'declarative',
            connector
        );
        if ('error' in parsedClause) {
            return { ok: false, error: parsedClause.error };
        }
        clauses.push(parsedClause.clause);
    }

    // Geometry layout across all clauses
    const lines: DiagramLayoutLine[] = [];
    const labels: DiagramLayoutLabel[] = [];

    const c0Foot = clauses[0] ? measureClauseFootprint(clauses[0]) : { heightUp: 26, depthDown: 24 };
    let currentY = Math.max(76, 26 + c0Foot.heightUp + 12);
    let maxRightX = 320;
    let maxBottomY = 180;
    let prevAnchorX = 120;
    let prevBaselineY = currentY;

    clauses.forEach((cl, cIdx) => {
        if (cIdx > 0) {
            const cFoot = measureClauseFootprint(cl);
            currentY = maxBottomY + Math.max(66, cFoot.heightUp + 32);
        }

        const res = layoutClause(cl, PADDING_X, currentY, lines, labels);
        maxRightX = Math.max(maxRightX, res.rightX);
        maxBottomY = Math.max(maxBottomY, res.bottomY);

        if (cIdx > 0 && cl.connector) {
            if (cl.connector.kind === 'relative') {
                const anteLbl = labels.find((l) => l.nodeId === cl.connector?.attachToNodeId);
                const relLbl = labels.find((l) => l.nodeId === cl.connector?.token?.id);
                const x1 = anteLbl ? anteLbl.x : prevAnchorX;
                const y1 = anteLbl ? anteLbl.y + 9 : prevBaselineY;
                const x2 = relLbl ? relLbl.x : res.verbAnchorX;
                const y2 = relLbl ? relLbl.y + 9 : currentY;
                lines.push({
                    id: `clause-conn-${cIdx}-rel`,
                    kind: 'clause-connector-dashed',
                    x1,
                    y1,
                    x2,
                    y2,
                    dashed: true,
                    strokeWidth: 1.5,
                    nodeId: cl.connector.token?.id,
                });
            } else {
                const connX = Math.min(prevAnchorX, res.verbAnchorX) - 18;
                lines.push({
                    id: `clause-conn-${cIdx}-v`,
                    kind: 'clause-connector-dashed',
                    x1: prevAnchorX,
                    y1: prevBaselineY,
                    x2: connX,
                    y2: currentY,
                    dashed: true,
                    strokeWidth: 1.5,
                    nodeId: cl.connector.token?.id,
                });
                if (cl.connector.token) {
                    labels.push({
                        id: `clause-conn-${cIdx}-lbl`,
                        nodeId: cl.connector.token.id,
                        text: cl.connector.token.text,
                        x: (prevAnchorX + connX) / 2 + 8,
                        y: (prevBaselineY + currentY) / 2,
                        anchor: 'start',
                        role: cl.connector.token.role,
                        pos: cl.connector.token.pos,
                    });
                }
            }
        }

        prevAnchorX = res.verbAnchorX;
        prevBaselineY = currentY;
    });

    // Enforce strict positive viewport bounds: zero negative Y or clipped labels/lines
    let minDrawnY = Infinity;
    let maxDrawnY = -Infinity;
    let maxDrawnX = 320;
    for (const ln of lines) {
        minDrawnY = Math.min(minDrawnY, ln.y1, ln.y2);
        maxDrawnY = Math.max(maxDrawnY, ln.y1, ln.y2);
        maxDrawnX = Math.max(maxDrawnX, ln.x1, ln.x2);
    }
    for (const lbl of labels) {
        const estW = estimateTextWidth(lbl.text, 15);
        const xRight =
            lbl.anchor === 'start'
                ? lbl.x + estW
                : lbl.anchor === 'middle'
                  ? lbl.x + estW / 2
                  : lbl.x;
        maxDrawnX = Math.max(maxDrawnX, xRight);
        const topOffset = lbl.angleDeg ? 14 : 18;
        const botOffset = lbl.angleDeg ? Math.ceil(estW * 0.72) + 12 : 24;
        minDrawnY = Math.min(minDrawnY, lbl.y - topOffset);
        maxDrawnY = Math.max(maxDrawnY, lbl.y + botOffset);
    }
    if (Number.isFinite(minDrawnY) && minDrawnY < 16) {
        const shiftY = Math.ceil(16 - minDrawnY);
        for (const ln of lines) {
            ln.y1 += shiftY;
            ln.y2 += shiftY;
        }
        for (const lbl of labels) {
            lbl.y += shiftY;
        }
        maxDrawnY += shiftY;
        maxBottomY += shiftY;
    }
    maxRightX = Math.max(maxRightX, maxDrawnX);
    maxBottomY = Math.max(maxBottomY, maxDrawnY);

    const width = Math.max(320, Math.ceil(maxRightX + PADDING_X));
    const height = Math.max(180, Math.ceil(maxBottomY + 24));

    const orderedTokens: DiagramToken[] = [];
    clauses.forEach((cl, idx) => {
        if (idx > 0 && cl.connector?.token && cl.connector.kind !== 'relative') {
            orderedTokens.push(cl.connector.token);
        }
        collectClauseTokens(cl, orderedTokens);
    });
    // Sort tokens by index for clean strip order
    orderedTokens.sort((a, b) => a.index - b.index);

    const svgMarkup = buildSvgMarkup(firstSentence, width, height, lines, labels);

    return {
        ok: true,
        inputSentence: rawInput,
        normalizedSentence: firstSentence,
        mood: clauses[0]?.sentenceMood ?? mood,
        clauses,
        tokens: orderedTokens,
        lines,
        labels,
        bounds: {
            width,
            height,
            viewBox: `0 0 ${width} ${height}`,
        },
        warnings,
        svgMarkup,
    };
}
