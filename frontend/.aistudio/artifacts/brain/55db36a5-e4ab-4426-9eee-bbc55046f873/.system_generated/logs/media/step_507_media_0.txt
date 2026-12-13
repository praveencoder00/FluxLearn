
import math


# E12 preferred resistor values per decade
E12_VALUES = [
    10, 12, 15, 18, 22, 27,
    33, 39, 47, 56, 68, 82
]

# Common resistor power ratings, in watts
STANDARD_POWER_RATINGS = [
    0.125, 0.25, 0.5, 1.0, 2.0, 5.0
]


def calculate_ohms_law(
    voltage: float | None,
    current: float | None,
    resistance: float | None
) -> dict:
    """
    Calculate the missing Ohm's law value.
    Exactly two of voltage, current and resistance must be supplied.

    Units:
        voltage: volts
        current: amperes
        resistance: ohms
    """

    supplied = {
        "voltage": voltage,
        "current": current,
        "resistance": resistance
    }

    known = {
        key: value
        for key, value in supplied.items()
        if value is not None
    }

    if len(known) != 2:
        raise ValueError(
            "Provide exactly two values: voltage, current or resistance."
        )

    for name, value in known.items():
        if value <= 0:
            raise ValueError(f"{name} must be greater than zero.")

    if voltage is None:
        voltage = current * resistance

    elif current is None:
        current = voltage / resistance

    elif resistance is None:
        resistance = voltage / current

    power = voltage * current

    return {
        "voltage_v": round(voltage, 6),
        "current_a": round(current, 9),
        "current_ma": round(current * 1000, 6),
        "resistance_ohms": round(resistance, 6),
        "power_w": round(power, 6),
        "formula": "V = I × R",
        "calculated_by": "python_calculation_engine"
    }


def get_next_e12_resistor(required_resistance: float) -> float:
    """
    Return the next E12 resistor value that is equal to
    or greater than the calculated required resistance.
    """

    if required_resistance <= 0:
        raise ValueError("Required resistance must be positive.")

    candidates = []

    for decade in range(-1, 10):
        multiplier = 10 ** decade

        for base_value in E12_VALUES:
            candidate = base_value * multiplier

            if candidate >= required_resistance:
                candidates.append(candidate)

    if not candidates:
        raise ValueError("Resistance value is outside the supported range.")

    return min(candidates)


def get_recommended_power_rating(
    resistor_power: float
) -> float:
    """
    Recommend a standard resistor power rating with
    approximately 2x power margin.
    """

    required_rating = resistor_power * 2

    for rating in STANDARD_POWER_RATINGS:
        if rating >= required_rating:
            return rating

    return STANDARD_POWER_RATINGS[-1]


def calculate_led_resistor(
    supply_voltage: float,
    led_forward_voltage: float,
    target_current_ma: float
) -> dict:
    """
    Calculate a series resistor for a single LED.

    Units:
        supply_voltage: volts
        led_forward_voltage: volts
        target_current_ma: milliamperes
    """

    if supply_voltage <= 0:
        raise ValueError("Supply voltage must be greater than zero.")

    if led_forward_voltage <= 0:
        raise ValueError("LED forward voltage must be greater than zero.")

    if target_current_ma <= 0:
        raise ValueError("Target current must be greater than zero.")

    if supply_voltage <= led_forward_voltage:
        raise ValueError(
            "Supply voltage must be greater than LED forward voltage."
        )

    target_current_a = target_current_ma / 1000
    resistor_voltage = supply_voltage - led_forward_voltage

    ideal_resistance = resistor_voltage / target_current_a

    # Select the next E12 value to avoid exceeding the target current.
    selected_resistance = get_next_e12_resistor(ideal_resistance)

    actual_current_a = resistor_voltage / selected_resistance
    actual_current_ma = actual_current_a * 1000

    resistor_power = actual_current_a ** 2 * selected_resistance
    recommended_power = get_recommended_power_rating(resistor_power)

    return {
        "supply_voltage_v": round(supply_voltage, 4),
        "led_forward_voltage_v": round(led_forward_voltage, 4),
        "resistor_voltage_v": round(resistor_voltage, 4),
        "target_current_ma": round(target_current_ma, 4),
        "ideal_resistance_ohms": round(ideal_resistance, 4),
        "recommended_resistance_ohms": round(selected_resistance, 4),
        "actual_current_ma": round(actual_current_ma, 4),
        "resistor_power_w": round(resistor_power, 6),
        "recommended_resistor_power_w": recommended_power,
        "formulas": {
            "resistor_voltage": "Vr = Vsupply - Vled",
            "resistance": "R = Vr / I",
            "resistor_power": "P = I² × R"
        },
        "calculated_by": "python_calculation_engine"
    }


def _validate_network(network: dict, used_ids: set[str]) -> None:
    """Validate a nested series/parallel resistor network."""

    if not isinstance(network, dict):
        raise ValueError("Each network element must be an object.")

    element_type = network.get("type")

    if element_type == "resistor":
        resistor_id = network.get("id")
        resistance = network.get("resistance_ohms")

        if not isinstance(resistor_id, str) or not resistor_id.strip():
            raise ValueError("Every resistor needs a non-empty id.")

        if resistor_id in used_ids:
            raise ValueError(f"Duplicate resistor id: {resistor_id}")

        used_ids.add(resistor_id)

        if (
            isinstance(resistance, bool)
            or not isinstance(resistance, (int, float))
            or not math.isfinite(resistance)
            or resistance <= 0
        ):
            raise ValueError(
                f"Resistor {resistor_id} must have a positive finite resistance."
            )

        return

    if element_type not in ("series", "parallel"):
        raise ValueError(
            "Element type must be 'resistor', 'series' or 'parallel'."
        )

    children = network.get("components")

    if not isinstance(children, list) or len(children) < 2:
        raise ValueError(
            f"A {element_type} network must contain at least two components."
        )

    for child in children:
        _validate_network(child, used_ids)


def _equivalent_resistance(network: dict) -> float:
    """Calculate equivalent resistance recursively."""

    element_type = network["type"]

    if element_type == "resistor":
        return float(network["resistance_ohms"])

    child_resistances = [
        _equivalent_resistance(child)
        for child in network["components"]
    ]

    if element_type == "series":
        return sum(child_resistances)

    # Parallel equivalent resistance:
    return 1.0 / sum(1.0 / r for r in child_resistances)


def _analyze_network_element(
    network: dict,
    voltage: float,
    current: float
) -> dict:
    """Calculate voltage, current and power throughout the network."""

    element_type = network["type"]
    equivalent_resistance = _equivalent_resistance(network)

    if element_type == "resistor":
        resistance = float(network["resistance_ohms"])

        return {
            "type": "resistor",
            "id": network["id"],
            "resistance_ohms": resistance,
            "voltage_v": voltage,
            "current_a": current,
            "current_ma": current * 1000,
            "power_w": voltage * current
        }

    results = []

    for child in network["components"]:
        child_resistance = _equivalent_resistance(child)

        if element_type == "series":
            # Every series component carries the same current.
            child_current = current
            child_voltage = child_current * child_resistance

        else:
            # Every parallel branch has the same voltage.
            child_voltage = voltage
            child_current = child_voltage / child_resistance

        results.append(
            _analyze_network_element(
                child,
                child_voltage,
                child_current
            )
        )

    return {
        "type": element_type,
        "equivalent_resistance_ohms": equivalent_resistance,
        "voltage_v": voltage,
        "current_a": current,
        "current_ma": current * 1000,
        "power_w": voltage * current,
        "components": results
    }


def calculate_resistor_network(
    supply_voltage: float,
    network: dict
) -> dict:
    """
    Analyze a nested series/parallel resistor network.

    Network element formats:

    Resistor:
        {
            "type": "resistor",
            "id": "R1",
            "resistance_ohms": 100
        }

    Series or parallel group:
        {
            "type": "series",
            "components": [...]
        }
    """

    if (
        isinstance(supply_voltage, bool)
        or not isinstance(supply_voltage, (int, float))
        or not math.isfinite(supply_voltage)
        or supply_voltage <= 0
    ):
        raise ValueError("Supply voltage must be a positive finite number.")

    used_ids = set()
    _validate_network(network, used_ids)

    total_resistance = _equivalent_resistance(network)
    total_current = supply_voltage / total_resistance
    total_power = supply_voltage * total_current

    details = _analyze_network_element(
        network,
        supply_voltage,
        total_current
    )

    return {
        "supply_voltage_v": supply_voltage,
        "equivalent_resistance_ohms": total_resistance,
        "total_current_a": total_current,
        "total_current_ma": total_current * 1000,
        "total_power_w": total_power,
        "network_analysis": details,
        "calculated_by": "python_calculation_engine"
    }



def _solve_linear_system(matrix: list[list[float]], rhs: list[float]) -> list[float]:
    """
    Solve Ax = b using Gaussian elimination with partial pivoting.
    Raises ValueError when the circuit matrix is singular.
    """
    n = len(rhs)

    if n == 0:
        return []

    a = [row[:] + [rhs[i]] for i, row in enumerate(matrix)]

    matrix_scale = max(
        (abs(value) for row in matrix for value in row),
        default=0.0
    )

    if matrix_scale == 0:
        raise ValueError("Circuit equations have no independent solution.")

    tolerance = matrix_scale * 1e-12

    # Forward elimination
    for col in range(n):
        pivot_row = max(
            range(col, n),
            key=lambda row: abs(a[row][col])
        )

        if abs(a[pivot_row][col]) <= tolerance:
            raise ValueError(
                "Circuit has no unique solution. Check for floating nodes, "
                "missing connections or conflicting ideal voltage sources."
            )

        a[col], a[pivot_row] = a[pivot_row], a[col]

        pivot = a[col][col]

        for row in range(col + 1, n):
            factor = a[row][col] / pivot

            if factor == 0:
                continue

            for j in range(col, n + 1):
                a[row][j] -= factor * a[col][j]

    # Back substitution
    solution = [0.0] * n

    for row in range(n - 1, -1, -1):
        remaining = sum(
            a[row][j] * solution[j]
            for j in range(row + 1, n)
        )

        solution[row] = (
            a[row][n] - remaining
        ) / a[row][row]

    return solution


def calculate_nodal_circuit(
    nodes: list[str],
    reference_node: str,
    branches: list[dict]
) -> dict:
    """
    DC Modified Nodal Analysis (MNA).

    Supported branches:
        Resistor:
            {
                "id": "R1",
                "type": "resistor",
                "from_node": "N1",
                "to_node": "GND",
                "resistance_ohms": 1000
            }

        Ideal voltage source:
            {
                "id": "V1",
                "type": "voltage_source",
                "from_node": "N1",
                "to_node": "GND",
                "voltage_v": 5
            }

    Voltage source polarity:
        V(from_node) - V(to_node) = voltage_v

    Branch current direction:
        Positive current flows from from_node to to_node.
    """

    if not isinstance(nodes, list) or len(nodes) < 2:
        raise ValueError("Provide at least two circuit nodes.")

    if not isinstance(reference_node, str) or reference_node not in nodes:
        raise ValueError("Reference node must be included in nodes.")

    if len(set(nodes)) != len(nodes):
        raise ValueError("Node names must be unique.")

    if any(not isinstance(node, str) or not node.strip() for node in nodes):
        raise ValueError("Node names must be non-empty strings.")

    if not isinstance(branches, list) or not branches:
        raise ValueError("Provide at least one circuit branch.")

    node_set = set(nodes)
    branch_ids = set()

    for branch in branches:
        if not isinstance(branch, dict):
            raise ValueError("Each branch must be an object.")

        branch_id = branch.get("id")
        branch_type = branch.get("type")
        from_node = branch.get("from_node")
        to_node = branch.get("to_node")

        if not isinstance(branch_id, str) or not branch_id.strip():
            raise ValueError("Every branch needs a non-empty id.")

        if branch_id in branch_ids:
            raise ValueError(f"Duplicate branch id: {branch_id}")

        branch_ids.add(branch_id)

        if branch_type not in ("resistor", "voltage_source"):
            raise ValueError(
                f"Unsupported branch type in {branch_id}."
            )

        if from_node not in node_set or to_node not in node_set:
            raise ValueError(
                f"Branch {branch_id} refers to an unknown node."
            )

        if from_node == to_node:
            raise ValueError(
                f"Branch {branch_id} cannot connect a node to itself."
            )

        if branch_type == "resistor":
            resistance = branch.get("resistance_ohms")

            if (
                isinstance(resistance, bool)
                or not isinstance(resistance, (int, float))
                or not math.isfinite(resistance)
                or resistance <= 0
            ):
                raise ValueError(
                    f"{branch_id} must have a positive finite resistance."
                )

        elif branch_type == "voltage_source":
            voltage = branch.get("voltage_v")

            if (
                isinstance(voltage, bool)
                or not isinstance(voltage, (int, float))
                or not math.isfinite(voltage)
            ):
                raise ValueError(
                    f"{branch_id} must have a finite voltage value."
                )

    # All non-reference node voltages are unknowns.
    unknown_nodes = [
        node for node in nodes
        if node != reference_node
    ]

    node_indices = {
        node: index
        for index, node in enumerate(unknown_nodes)
    }

    voltage_sources = [
        branch for branch in branches
        if branch["type"] == "voltage_source"
    ]

    node_count = len(unknown_nodes)
    source_count = len(voltage_sources)
    matrix_size = node_count + source_count

    matrix = [
        [0.0] * matrix_size
        for _ in range(matrix_size)
    ]

    rhs = [0.0] * matrix_size

    # Stamp resistor and voltage-source equations into the MNA matrix.
    for branch in branches:

        branch_type = branch["type"]
        from_node = branch["from_node"]
        to_node = branch["to_node"]

        if branch_type == "resistor":

            conductance = 1.0 / branch["resistance_ohms"]

            if from_node != reference_node:
                i = node_indices[from_node]
                matrix[i][i] += conductance

            if to_node != reference_node:
                j = node_indices[to_node]
                matrix[j][j] += conductance

            if (
                from_node != reference_node
                and to_node != reference_node
            ):
                i = node_indices[from_node]
                j = node_indices[to_node]

                matrix[i][j] -= conductance
                matrix[j][i] -= conductance

        else:
            # An ideal voltage source introduces one extra unknown:
            # its branch current.
            source_index = voltage_sources.index(branch)
            current_index = node_count + source_index

            if from_node != reference_node:
                i = node_indices[from_node]
                matrix[i][current_index] += 1.0
                matrix[current_index][i] += 1.0

            if to_node != reference_node:
                j = node_indices[to_node]
                matrix[j][current_index] -= 1.0
                matrix[current_index][j] -= 1.0

            rhs[current_index] = branch["voltage_v"]

    # Solve all node voltages and voltage-source currents.
    solution = _solve_linear_system(matrix, rhs)

    node_voltages = {
        reference_node: 0.0
    }

    for node, index in node_indices.items():
        node_voltages[node] = solution[index]

    source_currents = {
        branch["id"]: solution[node_count + index]
        for index, branch in enumerate(voltage_sources)
    }

    # Calculate branch currents, voltages and power.
    branch_results = []
    kcl_sums = {node: 0.0 for node in unknown_nodes}

    for branch in branches:

        from_node = branch["from_node"]
        to_node = branch["to_node"]

        voltage_drop = (
            node_voltages[from_node] -
            node_voltages[to_node]
        )

        if branch["type"] == "resistor":
            current = voltage_drop / branch["resistance_ohms"]
        else:
            current = source_currents[branch["id"]]

        power = voltage_drop * current

        # Positive branch current leaves from_node
        # and enters to_node.
        if from_node != reference_node:
            kcl_sums[from_node] += current

        if to_node != reference_node:
            kcl_sums[to_node] -= current

        branch_results.append({
            "id": branch["id"],
            "type": branch["type"],
            "from_node": from_node,
            "to_node": to_node,
            "voltage_drop_v": voltage_drop,
            "current_a": current,
            "current_ma": current * 1000,
            "power_w": power
        })

    kcl_residuals = {
        node: value
        for node, value in kcl_sums.items()
    }

    max_kcl_error = max(
        (abs(value) for value in kcl_residuals.values()),
        default=0.0
    )

    return {
        "reference_node": reference_node,
        "node_voltages_v": node_voltages,
        "branch_results": branch_results,
        "kcl_residuals_a": kcl_residuals,
        "max_kcl_error_a": max_kcl_error,
        "kcl_verified": max_kcl_error < 1e-9,
        "total_power_w": sum(
            result["power_w"]
            for result in branch_results
        ),
        "calculated_by": "python_mna_engine"
    }



def calculate_mesh_circuit(
    branches: list[dict],
    meshes: list[dict]
) -> dict:
    """
    Solve a planar DC circuit using mesh-current analysis.

    Branch format:
        {
            "id": "R1",
            "type": "resistor",
            "from_node": "A",
            "to_node": "B",
            "resistance_ohms": 1000
        }

    Or:
        {
            "id": "V1",
            "type": "voltage_source",
            "from_node": "A",
            "to_node": "B",
            "voltage_v": 5
        }

    Mesh format:
        {
            "id": "M1",
            "branches": [
                {"branch_id": "R1", "direction": 1},
                {"branch_id": "V1", "direction": -1}
            ]
        }

    Branch orientation:
        +1: traverse from from_node to to_node.
        -1: traverse from to_node to from_node.

    Voltage source convention:
        V(from_node) - V(to_node) = voltage_v.

    Mesh currents are positive in their defined traversal directions.
    """

    if not isinstance(branches, list) or not branches:
        raise ValueError("Provide at least one circuit branch.")

    if not isinstance(meshes, list) or not meshes:
        raise ValueError("Provide at least one mesh.")

    branch_map = {}

    # Validate branches.
    for branch in branches:

        if not isinstance(branch, dict):
            raise ValueError("Each branch must be an object.")

        branch_id = branch.get("id")
        branch_type = branch.get("type")

        if not isinstance(branch_id, str) or not branch_id.strip():
            raise ValueError("Every branch needs a non-empty id.")

        if branch_id in branch_map:
            raise ValueError(f"Duplicate branch id: {branch_id}")

        if branch_type not in ("resistor", "voltage_source"):
            raise ValueError(
                f"Unsupported branch type in {branch_id}."
            )

        from_node = branch.get("from_node")
        to_node = branch.get("to_node")

        if (
            not isinstance(from_node, str)
            or not from_node.strip()
            or not isinstance(to_node, str)
            or not to_node.strip()
        ):
            raise ValueError(
                f"{branch_id} must have valid from_node and to_node."
            )

        if from_node == to_node:
            raise ValueError(
                f"{branch_id} cannot connect a node to itself."
            )

        if branch_type == "resistor":
            resistance = branch.get("resistance_ohms")

            if (
                isinstance(resistance, bool)
                or not isinstance(resistance, (int, float))
                or not math.isfinite(resistance)
                or resistance <= 0
            ):
                raise ValueError(
                    f"{branch_id} needs a positive finite resistance."
                )

        else:
            voltage = branch.get("voltage_v")

            if (
                isinstance(voltage, bool)
                or not isinstance(voltage, (int, float))
                or not math.isfinite(voltage)
            ):
                raise ValueError(
                    f"{branch_id} needs a finite voltage value."
                )

        branch_map[branch_id] = branch

    # Validate meshes and construct branch-to-mesh incidence.
    mesh_ids = set()
    mesh_data = []
    used_branches = set()

    for mesh in meshes:

        if not isinstance(mesh, dict):
            raise ValueError("Each mesh must be an object.")

        mesh_id = mesh.get("id")

        if not isinstance(mesh_id, str) or not mesh_id.strip():
            raise ValueError("Every mesh needs a non-empty id.")

        if mesh_id in mesh_ids:
            raise ValueError(f"Duplicate mesh id: {mesh_id}")

        mesh_ids.add(mesh_id)

        path = mesh.get("branches")

        if not isinstance(path, list) or not path:
            raise ValueError(
                f"Mesh {mesh_id} must contain at least one branch."
            )

        entries = []
        seen_in_mesh = set()

        for item in path:

            if not isinstance(item, dict):
                raise ValueError(
                    f"Invalid branch entry in mesh {mesh_id}."
                )

            branch_id = item.get("branch_id")
            direction = item.get("direction")

            if branch_id not in branch_map:
                raise ValueError(
                    f"Unknown branch {branch_id} in mesh {mesh_id}."
                )

            if direction not in (-1, 1) or isinstance(direction, bool):
                raise ValueError(
                    "Mesh direction must be either 1 or -1."
                )

            if branch_id in seen_in_mesh:
                raise ValueError(
                    f"Branch {branch_id} occurs more than once "
                    f"in mesh {mesh_id}."
                )

            seen_in_mesh.add(branch_id)
            used_branches.add(branch_id)

            entries.append({
                "branch_id": branch_id,
                "direction": direction
            })

        # Verify that the supplied branch sequence forms a closed path.
        path_nodes = []

        for entry in entries:
            branch = branch_map[entry["branch_id"]]

            if entry["direction"] == 1:
                start_node = branch["from_node"]
                end_node = branch["to_node"]
            else:
                start_node = branch["to_node"]
                end_node = branch["from_node"]

            if not path_nodes:
                path_nodes.append(start_node)

            elif path_nodes[-1] != start_node:
                raise ValueError(
                    f"Mesh {mesh_id} is not continuous. "
                    f"Check branch order and directions."
                )

            path_nodes.append(end_node)

        if path_nodes[0] != path_nodes[-1]:
            raise ValueError(
                f"Mesh {mesh_id} is not closed. "
                f"The final node must connect to the starting node."
            )

        # Keep this existing code AFTER the validation.
        mesh_data.append({
            "id": mesh_id,
            "branches": entries
        })
   

    missing = set(branch_map) - used_branches

    if missing:
        raise ValueError(
            "Every branch must belong to at least one supplied mesh. "
            f"Unassigned branches: {sorted(missing)}"
        )

    mesh_count = len(mesh_data)

    # Build the mesh resistance matrix and voltage-source RHS.
    matrix = [
        [0.0] * mesh_count
        for _ in range(mesh_count)
    ]

    rhs = [0.0] * mesh_count

    for i, mesh_i in enumerate(mesh_data):

        for entry_i in mesh_i["branches"]:

            branch = branch_map[entry_i["branch_id"]]
            direction_i = entry_i["direction"]

            if branch["type"] == "resistor":

                resistance = branch["resistance_ohms"]

                for j, mesh_j in enumerate(mesh_data):

                    matching = next(
                        (
                            entry_j
                            for entry_j in mesh_j["branches"]
                            if entry_j["branch_id"] == entry_i["branch_id"]
                        ),
                        None
                    )

                    if matching is not None:
                        matrix[i][j] += (
                            resistance
                            * direction_i
                            * matching["direction"]
                        )

            else:
                # KVL: sum of voltage drops around each mesh is zero.
                rhs[i] -= (
                    direction_i * branch["voltage_v"]
                )

    mesh_solution = _solve_linear_system(matrix, rhs)

    mesh_currents = {
        mesh["id"]: mesh_solution[index]
        for index, mesh in enumerate(mesh_data)
    }

    # Calculate the actual current through every branch.
    branch_results = []

    for branch_id, branch in branch_map.items():

        branch_current = 0.0

        for index, mesh in enumerate(mesh_data):

            for entry in mesh["branches"]:

                if entry["branch_id"] == branch_id:
                    branch_current += (
                        entry["direction"] * mesh_solution[index]
                    )

        if branch["type"] == "resistor":
            voltage_drop = (
                branch_current * branch["resistance_ohms"]
            )
        else:
            voltage_drop = branch["voltage_v"]

        power = voltage_drop * branch_current

        branch_results.append({
            "id": branch_id,
            "type": branch["type"],
            "from_node": branch["from_node"],
            "to_node": branch["to_node"],
            "current_a": branch_current,
            "current_ma": branch_current * 1000,
            "voltage_drop_v": voltage_drop,
            "power_w": power
        })

    # Verify KVL around every supplied mesh.
    branch_result_map = {
        result["id"]: result
        for result in branch_results
    }

    kvl_residuals = {}

    for mesh in mesh_data:

        voltage_sum = 0.0

        for entry in mesh["branches"]:

            result = branch_result_map[entry["branch_id"]]

            voltage_sum += (
                entry["direction"] * result["voltage_drop_v"]
            )

        kvl_residuals[mesh["id"]] = voltage_sum

    max_kvl_error = max(
        (abs(value) for value in kvl_residuals.values()),
        default=0.0
    )

    total_power = sum(
        result["power_w"]
        for result in branch_results
    )

    return {
        "mesh_currents_a": mesh_currents,
        "mesh_currents_ma": {
            mesh_id: current * 1000
            for mesh_id, current in mesh_currents.items()
        },
        "branch_results": branch_results,
        "kvl_residuals_v": kvl_residuals,
        "max_kvl_error_v": max_kvl_error,
        "kvl_verified": max_kvl_error < 1e-9,
        "total_power_w": total_power,
        "power_conservation_verified": abs(total_power) < 1e-9,
        "calculated_by": "python_mesh_analysis_engine"
    }


def calculate_filter_response(
    filter_type: str,
    resistance_ohms: float,
    start_frequency_hz: float,
    end_frequency_hz: float,
    points: int = 50,
    inductance_h: float = None,
    capacitance_f: float = None
) -> dict:
    """
    Supports:
      RC: lowpass, highpass
      RL: lowpass, highpass
      Series RLC: lowpass, highpass, bandpass

    RLC output:
      lowpass  -> across capacitor
      highpass -> across inductor
      bandpass -> across resistor
    """

    if filter_type not in (
        "rc_lowpass", "rc_highpass",
        "rl_lowpass", "rl_highpass",
        "rlc_lowpass", "rlc_highpass", "rlc_bandpass"
    ):
        raise ValueError("Unsupported filter type.")

    if not math.isfinite(resistance_ohms) or resistance_ohms <= 0:
        raise ValueError("Resistance must be positive.")

    if (
        not math.isfinite(start_frequency_hz)
        or not math.isfinite(end_frequency_hz)
        or start_frequency_hz <= 0
        or end_frequency_hz <= start_frequency_hz
    ):
        raise ValueError("Invalid frequency range.")

    if isinstance(points, bool) or not isinstance(points, int) or not 2 <= points <= 201:
        raise ValueError("Points must be an integer between 2 and 201.")

    is_rc = filter_type.startswith("rc_")
    is_rl = filter_type.startswith("rl_")
    is_rlc = filter_type.startswith("rlc_")

    if is_rc or is_rlc:
        if (
            capacitance_f is None
            or not math.isfinite(capacitance_f)
            or capacitance_f <= 0
        ):
            raise ValueError("A positive capacitance is required.")

    if is_rl or is_rlc:
        if (
            inductance_h is None
            or not math.isfinite(inductance_h)
            or inductance_h <= 0
        ):
            raise ValueError("A positive inductance is required.")

    if is_rc:
        cutoff_hz = 1 / (
            2 * math.pi * resistance_ohms * capacitance_f
        )

    elif is_rl:
        cutoff_hz = resistance_ohms / (
            2 * math.pi * inductance_h
        )

    else:
        resonant_hz = 1 / (
            2 * math.pi * math.sqrt(inductance_h * capacitance_f)
        )
        q_factor = (
            2 * math.pi * resonant_hz * inductance_h
            / resistance_ohms
        )
        bandwidth_hz = resonant_hz / q_factor

    response = []

    # Logarithmic frequency sweep.
    log_start = math.log10(start_frequency_hz)
    log_end = math.log10(end_frequency_hz)

    for index in range(points):
        frequency = 10 ** (
            log_start
            + (log_end - log_start) * index / (points - 1)
        )

        if is_rc:
            ratio = frequency / cutoff_hz

            if filter_type == "rc_lowpass":
                gain = 1 / math.sqrt(1 + ratio ** 2)
            else:
                gain = ratio / math.sqrt(1 + ratio ** 2)

        elif is_rl:
            ratio = frequency / cutoff_hz

            if filter_type == "rl_lowpass":
                gain = 1 / math.sqrt(1 + ratio ** 2)
            else:
                gain = ratio / math.sqrt(1 + ratio ** 2)

        else:
            ratio = frequency / resonant_hz

            denominator = math.sqrt(
                (1 - ratio ** 2) ** 2
                + (ratio / q_factor) ** 2
            )

            if filter_type == "rlc_lowpass":
                gain = 1 / denominator

            elif filter_type == "rlc_highpass":
                gain = ratio ** 2 / denominator

            else:
                gain = (ratio / q_factor) / denominator

        gain_db = 20 * math.log10(max(gain, 1e-15))

        response.append({
            "frequency_hz": frequency,
            "gain": gain,
            "gain_db": gain_db
        })

    result = {
        "filter_type": filter_type,
        "resistance_ohms": resistance_ohms,
        "response": response,
        "calculated_by": "python_filter_engine"
    }

    if is_rc or is_rl:
        result["cutoff_frequency_hz"] = cutoff_hz

    else:
        result.update({
            "resonant_frequency_hz": resonant_hz,
            "quality_factor": q_factor,
            "bandwidth_hz": bandwidth_hz
        })

    return result



def calculate_wheatstone_bridge(
    r1: float,
    r2: float,
    r3: float,
    r4: float,
    supply_voltage: float
) -> dict:
    """
          Supply (+)
              |
          R1     R3
           |     |
           A-----B
           |     |
          R2     R4
              |
           Ground

    Bridge output = VA - VB
    """

    values = [r1, r2, r3, r4, supply_voltage]

    if any(
        isinstance(v, bool)
        or not isinstance(v, (int, float))
        or not math.isfinite(v)
        or v <= 0
        for v in values
    ):
        raise ValueError("All values must be positive finite numbers.")

    # Voltage at the two midpoint nodes.
    va = supply_voltage * r2 / (r1 + r2)
    vb = supply_voltage * r4 / (r3 + r4)

    output_voltage = va - vb

    # Balance condition: R1/R2 = R3/R4
    balanced = math.isclose(
        r1 * r4,
        r2 * r3,
        rel_tol=1e-9,
        abs_tol=1e-12
    )

    # Calculate unknown R4 when the bridge is balanced.
    unknown_r4 = (r2 * r3) / r1

    # Current through each divider branch.
    left_current = supply_voltage / (r1 + r2)
    right_current = supply_voltage / (r3 + r4)

    return {
        "node_a_voltage_v": va,
        "node_b_voltage_v": vb,
        "bridge_output_voltage_v": output_voltage,
        "bridge_balanced": balanced,
        "balance_condition": "R1 × R4 = R2 × R3",
        "calculated_unknown_r4_ohms": unknown_r4,
        "left_branch_current_a": left_current,
        "right_branch_current_a": right_current,
        "left_branch_current_ma": left_current * 1000,
        "right_branch_current_ma": right_current * 1000,
        "calculated_by": "python_wheatstone_engine"
    }


def calculate_clipper(
    clipper_type: str,
    amplitude_v: float,
    frequency_hz: float,
    bias_v: float = 0.0,
    diode_forward_voltage_v: float = 0.7,
    points: int = 400,
    cycles: float = 2.0
) -> dict:
    import math

    valid_types = {
        "series_positive_pass",
        "series_negative_pass",
        "shunt_positive_clip",
        "shunt_negative_clip"
    }

    if clipper_type not in valid_types:
        raise ValueError("Invalid clipper type.")

    values = [
        amplitude_v, frequency_hz, bias_v,
        diode_forward_voltage_v, cycles
    ]

    if any(not math.isfinite(v) for v in values):
        raise ValueError("All values must be finite.")

    if amplitude_v <= 0 or frequency_hz <= 0:
        raise ValueError("Amplitude and frequency must be positive.")

    if bias_v < 0 or diode_forward_voltage_v < 0:
        raise ValueError("Bias and diode voltage cannot be negative.")

    if not isinstance(points, int) or isinstance(points, bool) or not 100 <= points <= 2000:
        raise ValueError("Points must be between 100 and 2000.")

    if cycles <= 0:
        raise ValueError("Cycles must be positive.")

    threshold = bias_v + diode_forward_voltage_v
    duration = cycles / frequency_hz

    time_values = []
    input_values = []
    output_values = []

    for i in range(points):
        t = duration * i / (points - 1)
        vin = amplitude_v * math.sin(2 * math.pi * frequency_hz * t)

        if clipper_type == "series_positive_pass":
            vout = max(vin - threshold, 0.0)

        elif clipper_type == "series_negative_pass":
            vout = min(vin + threshold, 0.0)

        elif clipper_type == "shunt_positive_clip":
            vout = min(vin, threshold)

        else:  # shunt_negative_clip
            vout = max(vin, -threshold)

        time_values.append(round(t, 9))
        input_values.append(round(vin, 6))
        output_values.append(round(vout, 6))

    clipped_samples = sum(
        1 for vin, vout in zip(input_values, output_values)
        if not math.isclose(vin, vout, abs_tol=1e-6)
    )

    return {
        "clipper_type": clipper_type,
        "amplitude_v": amplitude_v,
        "frequency_hz": frequency_hz,
        "bias_v": bias_v,
        "diode_forward_voltage_v": diode_forward_voltage_v,
        "clipping_threshold_v": threshold,
        "time_s": time_values,
        "input_voltage_v": input_values,
        "output_voltage_v": output_values,
        "clipped_samples": clipped_samples,
        "calculated_by": "python_clipper_engine"
    }

def calculate_clamper(
    clamper_type: str,
    amplitude_v: float,
    frequency_hz: float,
    bias_v: float = 0,
    diode_forward_voltage_v: float = 0.7,
    points: int = 400,
    cycles: int = 2
):
    import math

    if clamper_type not in [
        "positive",
        "negative"
    ]:
        raise ValueError("Invalid clamper type")

    if amplitude_v <= 0 or frequency_hz <= 0:
        raise ValueError("Amplitude and frequency must be positive")

    if not 100 <= points <= 2000:
        raise ValueError("Points must be between 100 and 2000")

    if not 1 <= cycles <= 10:
        raise ValueError("Cycles must be between 1 and 10")

    total_time = cycles / frequency_hz
    time_values = []
    input_values = []
    output_values = []

    for i in range(points):
        t = total_time * i / (points - 1)

        vin = amplitude_v * math.sin(
            2 * math.pi * frequency_hz * t
        )

        if clamper_type == "positive":
            vout = (
                vin + amplitude_v
                + bias_v
                - diode_forward_voltage_v
            )
        else:
            vout = (
                vin - amplitude_v
                + bias_v
                + diode_forward_voltage_v
            )

        time_values.append(round(t, 8))
        input_values.append(round(vin, 6))
        output_values.append(round(vout, 6))

    return {
        "clamper_type": clamper_type,
        "time_s": time_values,
        "input_voltage_v": input_values,
        "output_voltage_v": output_values,
        "metadata": {
            "amplitude_v": amplitude_v,
            "frequency_hz": frequency_hz,
            "bias_v": bias_v,
            "diode_forward_voltage_v": diode_forward_voltage_v,
            "output_min_v": min(output_values),
            "output_max_v": max(output_values),
            "input_peak_to_peak_v": 2 * amplitude_v,
            "output_peak_to_peak_v": round(
                max(output_values) - min(output_values), 6
            ),
            "calculated_by": "python_clamper_engine"
        }
    }


import math


def calculate_voltage_multiplier(
    multiplier_type: str,
    input_voltage_rms: float,
    frequency_hz: float,
    capacitance_uf: float,
    load_resistance_ohms: float,
    diode_forward_voltage_v: float = 0.7,
):
    if multiplier_type not in ("doubler", "tripler"):
        raise ValueError("Type must be doubler or tripler")

    values = [
        input_voltage_rms,
        frequency_hz,
        capacitance_uf,
        load_resistance_ohms,
    ]

    if any(value <= 0 for value in values):
        raise ValueError("Voltage, frequency, capacitance and resistance must be positive")

    if diode_forward_voltage_v < 0:
        raise ValueError("Diode forward voltage cannot be negative")

    stages = 2 if multiplier_type == "doubler" else 3

    input_peak = input_voltage_rms * math.sqrt(2)

    # Simplified peak-charging approximation
    diode_losses = stages * diode_forward_voltage_v
    ideal_output = stages * input_peak
    no_load_output = max(0, ideal_output - diode_losses)

    capacitance_f = capacitance_uf * 1e-6
    load_current = no_load_output / load_resistance_ohms

    # Approximate ripple for a half-wave charging model
    ripple_voltage = load_current / (frequency_hz * capacitance_f)

    average_output = max(0, no_load_output - ripple_voltage / 2)

    return {
        "multiplier_type": multiplier_type,
        "stages": stages,
        "input_voltage_rms": round(input_voltage_rms, 4),
        "input_peak_voltage": round(input_peak, 4),
        "ideal_output_voltage": round(ideal_output, 4),
        "diode_voltage_loss": round(diode_losses, 4),
        "no_load_output_voltage": round(no_load_output, 4),
        "load_current_a": round(average_output / load_resistance_ohms, 6),
        "load_current_ma": round(
            average_output / load_resistance_ohms * 1000, 4
        ),
        "ripple_voltage_v": round(ripple_voltage, 4),
        "estimated_average_output_voltage": round(average_output, 4),
        "calculated_by": "python_voltage_multiplier_engine",
        "model_assumption": (
            "Simplified peak-charging model; not a transient circuit simulation."
        ),
    }


def calculate_zener_regulator(
    input_voltage: float,
    zener_voltage: float,
    series_resistance: float,
    load_resistance: float,
):
    values = [input_voltage, zener_voltage, series_resistance, load_resistance]

    if any(value <= 0 for value in values):
        raise ValueError("All values must be positive")

    if input_voltage <= zener_voltage:
        return {
            "regulation_status": "not_regulating",
            "output_voltage": input_voltage,
            "zener_current_a": 0,
            "load_current_a": input_voltage / load_resistance,
            "series_current_a": 0,
            "zener_power_w": 0,
            "message": "Input voltage is not greater than the Zener voltage."
        }

    series_current = (input_voltage - zener_voltage) / series_resistance
    load_current = zener_voltage / load_resistance
    zener_current = series_current - load_current

    if zener_current <= 0:
        output_voltage = (
            input_voltage * load_resistance
            / (series_resistance + load_resistance)
        )

        return {
            "regulation_status": "not_regulating",
            "output_voltage": round(output_voltage, 4),
            "zener_current_a": 0,
            "load_current_a": round(output_voltage / load_resistance, 6),
            "series_current_a": round(
                (input_voltage - output_voltage) / series_resistance, 6
            ),
            "zener_power_w": 0,
            "message": "Insufficient current is available to maintain Zener breakdown."
        }

    return {
        "regulation_status": "regulating",
        "output_voltage": round(zener_voltage, 4),
        "series_current_a": round(series_current, 6),
        "load_current_a": round(load_current, 6),
        "zener_current_a": round(zener_current, 6),
        "zener_current_ma": round(zener_current * 1000, 4),
        "zener_power_w": round(zener_voltage * zener_current, 6),
        "message": "Zener diode is regulating the output voltage."
    }


import math


def calculate_ac_to_dc_supply(
    primary_voltage_rms: float,
    secondary_voltage_rms: float,
    frequency_hz: float,
    capacitance_uf: float,
    load_resistance_ohms: float,
    regulator_output_voltage: float = 5.0,
    regulator_dropout_voltage: float = 2.0,
    diode_forward_voltage_v: float = 0.7,
):
    values = [
        primary_voltage_rms,
        secondary_voltage_rms,
        frequency_hz,
        capacitance_uf,
        load_resistance_ohms,
        regulator_output_voltage,
    ]

    if any(value <= 0 for value in values):
        raise ValueError("All voltage, frequency, capacitance and resistance values must be positive")

    if secondary_voltage_rms > primary_voltage_rms:
        raise ValueError("Secondary voltage cannot exceed primary voltage in this step-down model")

    if regulator_dropout_voltage < 0 or diode_forward_voltage_v < 0:
        raise ValueError("Voltage drops cannot be negative")

    # 1. Transformer
    transformer_ratio = primary_voltage_rms / secondary_voltage_rms

    # 2. Bridge rectifier: two diodes conduct in each half-cycle
    secondary_peak = secondary_voltage_rms * math.sqrt(2)
    rectified_peak = max(
        0,
        secondary_peak - 2 * diode_forward_voltage_v
    )

    # 3. Filter capacitor
    capacitance_f = capacitance_uf * 1e-6
    ripple_frequency = 2 * frequency_hz

    estimated_load_current = (
        regulator_output_voltage / load_resistance_ohms
    )

    ripple_voltage = (
        estimated_load_current / (ripple_frequency * capacitance_f)
    )

    average_filtered_voltage = max(
        0, rectified_peak - ripple_voltage / 2
    )

    minimum_filtered_voltage = max(
        0, rectified_peak - ripple_voltage
    )

    # 4. Regulator
    required_input_voltage = (
        regulator_output_voltage + regulator_dropout_voltage
    )

    regulating = minimum_filtered_voltage >= required_input_voltage

    if regulating:
        actual_output_voltage = regulator_output_voltage
    else:
        actual_output_voltage = min(
            regulator_output_voltage,
            max(0, minimum_filtered_voltage - regulator_dropout_voltage)
        )

    # 5. Load
    output_current = actual_output_voltage / load_resistance_ohms
    output_power = actual_output_voltage * output_current

    return {
        "transformer": {
            "primary_voltage_rms": primary_voltage_rms,
            "secondary_voltage_rms": secondary_voltage_rms,
            "turns_ratio": round(transformer_ratio, 4)
        },
        "bridge_rectifier": {
            "secondary_peak_voltage": round(secondary_peak, 4),
            "diode_voltage_loss": round(2 * diode_forward_voltage_v, 4),
            "rectified_peak_voltage": round(rectified_peak, 4)
        },
        "filter_capacitor": {
            "capacitance_uf": capacitance_uf,
            "ripple_frequency_hz": ripple_frequency,
            "ripple_voltage_v": round(ripple_voltage, 4),
            "average_filtered_voltage": round(average_filtered_voltage, 4),
            "minimum_filtered_voltage": round(minimum_filtered_voltage, 4)
        },
        "regulator": {
            "status": "regulating" if regulating else "dropout",
            "required_input_voltage": round(required_input_voltage, 4),
            "output_voltage": round(actual_output_voltage, 4)
        },
        "load": {
            "resistance_ohms": load_resistance_ohms,
            "output_current_a": round(output_current, 6),
            "output_current_ma": round(output_current * 1000, 4),
            "output_power_w": round(output_power, 4)
        },
        "calculated_by": "python_ac_to_dc_engine",
        "model_assumption": (
            "Simplified full-wave rectifier and capacitor model. "
            "Transformer losses, regulator efficiency and transient behavior are ignored."
        )
    }
