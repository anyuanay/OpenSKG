import numpy as np
import networkx as nx
from dataclasses import dataclass
from app.models.course import KnowledgeGraph


@dataclass
class CKGGraph:
    concept_ids: list[str]
    graph: nx.DiGraph
    C: np.ndarray  # cost matrix (n x n)
    p: np.ndarray  # uniform distribution (n,)


class CKGBuilder:
    def build(self, kg: KnowledgeGraph) -> CKGGraph:
        concept_ids = [c.id for c in kg.concepts]
        n = len(concept_ids)

        if n == 0:
            return CKGGraph(
                concept_ids=[],
                graph=nx.DiGraph(),
                C=np.array([[]]),
                p=np.array([]),
            )

        G = nx.DiGraph()
        for c in kg.concepts:
            G.add_node(c.id, name=c.name)
        for r in kg.relationships:
            if r.source in G and r.target in G:
                G.add_edge(r.source, r.target, relation=r.name)

        # Build shortest-path cost matrix
        idx = {cid: i for i, cid in enumerate(concept_ids)}
        C = np.full((n, n), float(n))  # default: max distance = n
        undirected = G.to_undirected()
        for i, cid in enumerate(concept_ids):
            lengths = nx.single_source_shortest_path_length(undirected, cid)
            for target, dist in lengths.items():
                C[i][idx[target]] = float(dist)
        np.fill_diagonal(C, 0.0)

        # Normalize
        if C.max() > 0:
            C = C / C.max()

        p = np.ones(n) / n

        return CKGGraph(concept_ids=concept_ids, graph=G, C=C, p=p)
