import { type CardItem, type CatalogItem, catalogItems, isPotionItem, isRelicItem } from "./catalog";
import { type CurrentRunState, type RunEntry } from "./runState";

export type RecommendationPriority = "low" | "medium" | "high";

export type Recommendation = {
  title: string;
  priority: RecommendationPriority;
  scoreImpact: number;
  relatedItemIds: string[];
  explanation: string;
};

type CardMatcher = (card: CardItem) => boolean;

export function getRunRecommendations(run: CurrentRunState): Recommendation[] {
  const knownDeckCards = run.deck.map((entry) => entry.catalogItem).filter(isCardItem);
  const knownRelics = run.relics.map((entry) => entry.catalogItem).filter(isRelicItem);
  const knownPotions = run.potions.map((entry) => entry.catalogItem).filter(isPotionItem);
  const recommendations: Recommendation[] = [];
  const defensiveCards = knownDeckCards.filter(isDefensiveCard);
  const lowHp = run.hp / run.maxHp < 0.35;
  const hasEnergyRelic = knownRelics.some((relic) => relic.tags.includes("energy"));

  if (knownDeckCards.length > 0 && defensiveCards.length / knownDeckCards.length < 0.35) {
    recommendations.push({
      title: "Add reliable block",
      priority: lowHp ? "high" : "medium",
      scoreImpact: lowHp ? 95 : 80,
      relatedItemIds: relatedItemIds(run, isDefensiveCard),
      explanation: lowHp
        ? "The deck has few defensive cards, and low HP makes reliable block urgent."
        : "The deck has few defensive cards for the current run."
    });
  }

  if (!knownDeckCards.some(hasScalingTag)) {
    recommendations.push({
      title: "Find scaling damage",
      priority: "medium",
      scoreImpact: 70,
      relatedItemIds: relatedItemIds(run, hasScalingTag),
      explanation: "The deck does not yet have strength or scaling tools for longer fights."
    });
  }

  if (averageCost(knownDeckCards) > 1.25 && !hasEnergyRelic) {
    recommendations.push({
      title: "Watch the energy curve",
      priority: "low",
      scoreImpact: 50,
      relatedItemIds: relatedItemIds(run, (card) => card.cost <= 1),
      explanation: "The known cards are leaning expensive, so cheaper plays or draw can smooth turns."
    });
  }

  if (knownRelics.some((relic) => relic.name === "Sozu")) {
    recommendations.push({
      title: "Potion rewards are blocked",
      priority: "medium",
      scoreImpact: 65,
      relatedItemIds: knownRelics.filter((relic) => relic.name === "Sozu").map((relic) => relic.id),
      explanation: "Sozu gives energy but prevents future potion pickups, so route and spend potions with that limit in mind."
    });
  }

  if (knownRelics.some((relic) => relic.name === "Sacred Bark") && knownPotions.length > 0) {
    recommendations.push({
      title: "Potion value is doubled",
      priority: "medium",
      scoreImpact: 68,
      relatedItemIds: [
        ...knownRelics.filter((relic) => relic.name === "Sacred Bark").map((relic) => relic.id),
        ...knownPotions.map((potion) => potion.id)
      ],
      explanation: "Sacred Bark doubles potion effects, so current potions can solve tougher elite or boss turns."
    });
  }

  return recommendations.sort((a, b) => b.scoreImpact - a.scoreImpact);
}

function relatedItemIds(run: CurrentRunState, matcher: CardMatcher): string[] {
  const choiceIds = matchingEntryIds(run.availableChoices, matcher);

  if (choiceIds.length > 0) {
    return choiceIds;
  }

  const deckIds = matchingEntryIds(run.deck, matcher);

  if (deckIds.length > 0) {
    return deckIds;
  }

  return catalogItems.filter(isCardItem).filter(matcher).map((item) => item.id);
}

function matchingEntryIds(entries: RunEntry[], matcher: CardMatcher): string[] {
  return entries
    .map((entry) => entry.catalogItem)
    .filter(isCardItem)
    .filter(matcher)
    .map((item) => item.id);
}

function isDefensiveCard(card: CardItem): boolean {
  return card.cardType === "Skill" || card.tags.includes("block");
}

function hasScalingTag(item: CatalogItem): item is CardItem {
  return isCardItem(item) && (item.tags.includes("strength") || item.tags.includes("scaling"));
}

function averageCost(cards: CardItem[]): number {
  if (cards.length === 0) {
    return 0;
  }

  return cards.reduce((total, card) => total + card.cost, 0) / cards.length;
}

function isCardItem(item: CatalogItem | undefined): item is CardItem {
  return item?.kind === "card";
}
