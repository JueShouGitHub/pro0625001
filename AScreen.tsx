import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ImageBackground,
  Animated,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ModalConfig {
  title: string;
  message: string;
  type: 'success' | 'error' | 'info';
  onConfirm?: () => void;
}

const GameModal = ({ visible, config, onClose }: { visible: boolean; config: ModalConfig; onClose: () => void }) => {
  const [scaleAnim] = useState(new Animated.Value(0));
  const [opacityAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, scaleAnim, opacityAnim]);

  if (!visible) return null;

  const handleConfirm = () => {
    onClose();
    config.onConfirm?.();
  };

  const typeColors = {
    success: {
      bg: '#2ECC71',
      border: '#27AE60',
      text: '#FFF',
      icon: '✓',
    },
    error: {
      bg: '#E74C3C',
      border: '#C0392B',
      text: '#FFF',
      icon: '✗',
    },
    info: {
      bg: '#3498DB',
      border: '#2980B9',
      text: '#FFF',
      icon: 'ℹ',
    },
  };

  const colors = typeColors[config.type];

  return (
    <Animated.View
      style={[
        styles.modalOverlay,
        { opacity: opacityAnim },
      ]}
      onPress={onClose}
    >
      <Animated.View
        style={[
          styles.modalContainer,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View
          style={[
            styles.modalHeader,
            { backgroundColor: colors.bg, borderColor: colors.border },
          ]}
        >
          <Text style={styles.modalIcon}>{colors.icon}</Text>
          <Text style={styles.modalTitle}>{config.title}</Text>
        </View>

        <View style={styles.modalContent}>
          <Text style={styles.modalMessage}>{config.message}</Text>
        </View>

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={[styles.modalBtn, { backgroundColor: colors.bg }]}
            onPress={handleConfirm}
          >
            <Text style={[styles.modalBtnText, { color: colors.text }]}>OK</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerTR} />
        <View style={styles.modalCornerBL} />
        <View style={styles.modalCornerBR} />
      </Animated.View>
    </Animated.View>
  );
};

const SUITS = {
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
  SPADES: '♠',
};

const SUIT_TYPES = {
  HEARTS: 'hearts',
  DIAMONDS: 'diamonds',
  CLUBS: 'clubs',
  SPADES: 'spades',
};

const SUIT_COLORS = {
  hearts: { primary: '#FFF0F0', dark: '#E74C3C', light: '#FFE5E5', text: '#C0392B' },
  diamonds: { primary: '#FFF0E6', dark: '#E67E22', light: '#FFE5CC', text: '#D35400' },
  clubs: { primary: '#F0F0F0', dark: '#2C3E50', light: '#E8E8E8', text: '#1A1A1A' },
  spades: { primary: '#F0F0F0', dark: '#2C3E50', light: '#E8E8E8', text: '#1A1A1A' },
};

const CARD_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const generateDeck = () => {
  const cards = [];
  let id = 0;

  Object.entries(SUIT_TYPES).forEach(([suitName, suitType]) => {
    CARD_RANKS.forEach(rank => {
      cards.push({
        id: id++,
        suit: suitType,
        rank,
        flipped: true,
        selected: false,
      });
    });
  });

  return cards.sort(() => Math.random() - 0.5);
};

const getRankDisplay = (rank) => {
  const rankMap = {
    'A': 'A',
    'J': 'J',
    'Q': 'Q',
    'K': 'K',
  };
  return rankMap[rank] || rank;
};

const PokerCard = ({ card, selected, onPress, size, flipped }) => {
  const [flipAnim] = useState(new Animated.Value(flipped ? 0 : 1));
  const [scaleAnim] = useState(new Animated.Value(1));
  const colors = SUIT_COLORS[card.suit];
  const suitSymbol = SUITS[Object.keys(SUIT_TYPES).find(k => SUIT_TYPES[k] === card.suit).toUpperCase()];

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={1}
      style={{ width: size * 0.8, height: size * 1.2 }}
    >
      <Animated.View
        style={{
          width: '100%',
          height: '100%',
          transform: [{ scale: scaleAnim }, { rotateY: frontInterpolate }],
          perspective: 1000,
        }}
      >
        {/* Card Back */}
        {flipped && (
          <View
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              backgroundColor: '#1a5490',
              borderRadius: 4,
              borderWidth: 1,
              borderColor: '#0d2d5a',
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.2,
              shadowRadius: 4,
              elevation: 5,
            }}
          >
            {/* Back Pattern */}
            <View
              style={{
                width: '90%',
                height: '95%',
                borderWidth: 2,
                borderColor: '#2a7abd',
                borderRadius: 3,
              }}
            />
          </View>
        )}

        {/* Card Front */}
        {!flipped && (
          <View
            style={{
              flex: 1,
              backgroundColor: colors.primary,
              borderRadius: 4,
              borderWidth: 1.5,
              borderColor: colors.dark,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 5,
            }}
          >
            {/* Top Highlight */}
            <View
              style={{
                height: '18%',
                backgroundColor: colors.light,
                opacity: 0.7,
              }}
            />

            {/* Inner Border */}
            <View
              style={{
                position: 'absolute',
                top: 3,
                left: 3,
                right: 3,
                bottom: 3,
                borderWidth: 1,
                borderColor: 'rgba(0,0,0,0.08)',
                borderRadius: 3,
              }}
            />

            {/* Main Content */}
            <View
              style={{
                flex: 1,
                justifyContent: 'space-around',
                alignItems: 'center',
              }}
            >
              {/* Top Left */}
              <View
                style={{
                  position: 'absolute',
                  top: 4,
                  left: 4,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: size * 0.2,
                    fontWeight: '900',
                    color: colors.text,
                  }}
                >
                  {getRankDisplay(card.rank)}
                </Text>
                <Text
                  style={{
                    fontSize: size * 0.18,
                    fontWeight: '700',
                    color: colors.text,
                    marginTop: -2,
                  }}
                >
                  {suitSymbol}
                </Text>
              </View>

              {/* Center Large Suit */}
              <Text
                style={{
                  fontSize: size * 0.35,
                  color: colors.text,
                  fontWeight: '900',
                }}
              >
                {suitSymbol}
              </Text>

              {/* Center Rank */}
              <Text
                style={{
                  fontSize: size * 0.28,
                  fontWeight: '900',
                  color: colors.text,
                  marginTop: -8,
                }}
              >
                {getRankDisplay(card.rank)}
              </Text>

              {/* Bottom Right (Rotated) */}
              <View
                style={{
                  position: 'absolute',
                  bottom: 4,
                  right: 4,
                  alignItems: 'center',
                  transform: [{ rotate: '180deg' }],
                }}
              >
                <Text
                  style={{
                    fontSize: size * 0.2,
                    fontWeight: '900',
                    color: colors.text,
                  }}
                >
                  {getRankDisplay(card.rank)}
                </Text>
                <Text
                  style={{
                    fontSize: size * 0.18,
                    fontWeight: '700',
                    color: colors.text,
                    marginTop: -2,
                  }}
                >
                  {suitSymbol}
                </Text>
              </View>
            </View>

            {/* Bottom Shadow */}
            <View
              style={{
                height: '10%',
                backgroundColor: 'rgba(0,0,0,0.08)',
              }}
            />

            {/* Selected Indicator */}
            {selected && (
              <View
                style={{
                  position: 'absolute',
                  top: -2,
                  left: -2,
                  right: -2,
                  bottom: -2,
                  borderRadius: 4,
                  borderWidth: 2.5,
                  borderColor: '#FF8C42',
                }}
              />
            )}
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};

export default function PokerGame() {
  const [deck, setDeck] = useState([]);
  const [hand, setHand] = useState([]);
  const [score, setScore] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [pairs, setPairs] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalConfig, setModalConfig] = useState<ModalConfig>({
    title: '',
    message: '',
    type: 'info',
  });

  const showModal = (config: ModalConfig) => {
    setModalConfig(config);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  useEffect(() => {
    startNewGame();
  }, []);

  const startNewGame = () => {
    const newDeck = generateDeck();
    setDeck(newDeck);
    setHand(newDeck.slice(0, 12).map(card => ({ ...card, flipped: true })));
    setScore(0);
    setPairs(0);
  };

  const toggleCard = (cardId) => {
    setHand(prev =>
      prev.map(card =>
        card.id === cardId ? { ...card, flipped: !card.flipped, selected: !card.selected } : card
      )
    );
  };

  const handleCheck = () => {
    const selectedCards = hand.filter(c => c.selected && !c.flipped);

    if (selectedCards.length < 2) {
      showModal({
        title: 'Hint',
        message: 'Please select at least 2 cards',
        type: 'info',
      });
      return;
    }

    // Check for combinations
    const suits = selectedCards.map(c => c.suit);
    const ranks = selectedCards.map(c => c.rank);

    const isSameSuit = new Set(suits).size === 1;
    const isSameRank = new Set(ranks).size === 1;
    const isSequence = isConsecutive(selectedCards.map(c => CARD_RANKS.indexOf(c.rank)));

    if (isSequence && isSameSuit) {
      showModal({
        title: 'Success!',
        message: 'Straight Flush!',
        type: 'success',
        onConfirm: () => {
          const newPairs = pairs + selectedCards.length;
          setPairs(newPairs);
          setScore(score + selectedCards.length * 10);
          setRounds(rounds + 1);

          if (hand.length <= 4) {
            startNewGame();
          } else {
            setHand(prev => prev.filter(c => !c.selected));
          }
        },
      });
    } else if (isSameRank) {
      showModal({
        title: 'Success!',
        message: 'Same Rank!',
        type: 'success',
        onConfirm: () => {
          const newPairs = pairs + Math.floor(selectedCards.length / 2);
          setPairs(newPairs);
          setScore(score + Math.floor(selectedCards.length / 2) * 5);
          setRounds(rounds + 1);

          if (hand.length <= 4) {
            startNewGame();
          } else {
            setHand(prev => prev.filter(c => !c.selected));
          }
        },
      });
    } else if (isSameSuit) {
      showModal({
        title: 'Success!',
        message: 'Same Suit!',
        type: 'success',
        onConfirm: () => {
          const newPairs = pairs + 1;
          setPairs(newPairs);
          setScore(score + selectedCards.length * 3);
          setRounds(rounds + 1);

          if (hand.length <= 4) {
            startNewGame();
          } else {
            setHand(prev => prev.filter(c => !c.selected));
          }
        },
      });
    } else {
      showModal({
        title: 'No Match',
        message: 'No combination found',
        type: 'error',
      });
    }
  };

  const isConsecutive = (ranks) => {
    const sorted = [...ranks].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] !== sorted[i - 1] + 1) return false;
    }
    return true;
  };

  const handleReset = () => {
    setHand(prev =>
      prev.map(card => ({ ...card, selected: false }))
    );
  };

  const screenWidth = Dimensions.get('window').width;
  const cardSize = (screenWidth - 50) / 4;
  const selectedCount = hand.filter(c => c.selected).length;

  return (
    <SafeAreaView style={styles.container}>
      <ImageBackground
        source={require('./assets/images/bg.png')}
        style={styles.gameArea}
        resizeMode="cover"
      >
        <View style={styles.header}>
          <Text style={styles.title}>♠ Poker</Text>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Rounds</Text>
              <Text style={styles.statValue}>{rounds}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Pairs</Text>
              <Text style={styles.statValue}>{pairs}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Score</Text>
              <Text style={styles.statValue}>{score}</Text>
            </View>
          </View>
        </View>


        <Text style={styles.info}>Selected: {selectedCount}/{hand.length}</Text>

        <ScrollView style={styles.scrollContainer}>
          <View style={[styles.cardsGrid, { width: screenWidth - 20 }]}>
            {hand.map(card => (
              <View key={card.id} style={{ alignItems: 'center', marginBottom: 16 }}>
                <PokerCard
                  card={card}
                  selected={card.selected && !card.flipped}
                  onPress={() => toggleCard(card.id)}
                  size={cardSize}
                  flipped={card.flipped}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      </ImageBackground>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.btn} onPress={handleReset}>
          <Text style={styles.btnText}>Reset</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnCheck, selectedCount < 2 && { opacity: 0.5 }]}
          onPress={handleCheck}
          disabled={selectedCount < 2}
        >
          <Text style={[styles.btnText, styles.btnCheckText]}>Check</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btn} onPress={startNewGame}>
          <Text style={styles.btnText}>New Game</Text>
        </TouchableOpacity>
      </View>

      <GameModal
        visible={modalVisible}
        config={modalConfig}
        onClose={closeModal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3EEE6',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    // backgroundColor: '#8B5A3C',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: 1,
  },
  stats: {
    flexDirection: 'row',
    gap: 16,
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFE680',
  },
  gameArea: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  info: {
    fontSize: 13,
    color: '#888',
    marginBottom: 12,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  scrollContainer: {
    flex: 1,
    marginTop: 100,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EAE0D8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  btn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 8,
    backgroundColor: '#E8DCD4',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  btnCheck: {
    backgroundColor: '#FF6B35',
    elevation: 2,
    shadowOpacity: 0.15,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    letterSpacing: 0.5,
  },
  btnCheckText: {
    color: '#FFF',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    width: '80%',
    maxWidth: 320,
    backgroundColor: '#FFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
    borderWidth: 3,
    borderColor: '#8B5A3C',
  },
  modalHeader: {
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    borderBottomWidth: 2,
  },
  modalIcon: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFF',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: 1,
  },
  modalContent: {
    paddingVertical: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
    backgroundColor: '#FDFDFD',
  },
  modalMessage: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  modalFooter: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: '#FFF',
    alignItems: 'center',
  },
  modalBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  modalBtnText: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  modalCornerTL: {
    position: 'absolute',
    top: -8,
    left: -8,
    width: 20,
    height: 20,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FFD700',
    borderRadius: 4,
  },
  modalCornerTR: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 20,
    height: 20,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#FFD700',
    borderRadius: 4,
  },
  modalCornerBL: {
    position: 'absolute',
    bottom: -8,
    left: -8,
    width: 20,
    height: 20,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#FFD700',
    borderRadius: 4,
  },
  modalCornerBR: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    width: 20,
    height: 20,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#FFD700',
    borderRadius: 4,
  },
});