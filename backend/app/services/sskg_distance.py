import numpy as np
import ot
from app.models.simulation import StudentAgent
from app.services.ckg_builder import CKGGraph


class SSKGDistanceCalculator:
    def compute(self, student: StudentAgent, ckg_graph: CKGGraph) -> float:
        """Compute Gromov-Wasserstein distance between the student's SSKG and the CKG.

        Uses p_eff (AoI-adjusted retrievable mastery) rather than raw p_base.
        Returns a float in [0, 1] where 0 means perfect alignment.
        """
        n = len(ckg_graph.concept_ids)
        if n == 0:
            return 0.0

        p_ckg = ckg_graph.p.copy()

        # Build student distribution from p_eff (retrievable mastery)
        p_sskg = np.array([
            student.node_states[cid].p_eff if cid in student.node_states else 0.0
            for cid in ckg_graph.concept_ids
        ])
        total = p_sskg.sum()
        if total > 0:
            p_sskg = p_sskg / total
        else:
            p_sskg = np.ones(n) / n

        C_ckg = ckg_graph.C.copy()
        # Student cost matrix: scale CKG distances by inverse mastery
        # Concepts with low mastery are "further" in student's space
        C_sskg = C_ckg * (1 - p_sskg[:, None])
        C_sskg = np.clip(C_sskg, 0, None)

        try:
            gw_dist = ot.gromov.gromov_wasserstein2(
                C_sskg, C_ckg, p_sskg, p_ckg,
                loss_fun="square_loss",
            )
            return float(np.clip(gw_dist, 0, 1))
        except Exception:
            return float(np.sum(np.abs(p_sskg - p_ckg)) / 2)
