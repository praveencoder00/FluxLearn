
import os
import json
import logging
from typing import Optional, Literal
from calculation_engine import calculate_nodal_circuit
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator
from groq import AsyncGroq
from calculation_engine import calculate_mesh_circuit
from calculation_engine import calculate_filter_response
from calculation_engine import calculate_voltage_multiplier
from calculation_engine import calculate_zener_regulator
from calculation_engine import calculate_ac_to_dc_supply


from calculation_engine import (
    calculate_ohms_law,
    calculate_led_resistor,
    calculate_resistor_network,
    calculate_nodal_circuit,
    calculate_mesh_circuit,
    calculate_filter_response,
    calculate_wheatstone_bridge,
    calculate_clipper,
    calculate_clamper,
    calculate_voltage_multiplier,
    calculate_zener_regulator,
    calculate_ac_to_dc_supply
)
# ============================================================
# CONFIGURATION
# ============================================================

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("circuitlab")

client = AsyncGroq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="CircuitLab API",
    description="Electronics learning, AI tutoring and circuit calculations.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"https://.*\.(vercel\.app|run\.app)",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# AI TUTOR SYSTEM PROMPT — ADAPTIVE TEACHING STYLE
# ============================================================

SYSTEM_PROMPT = """
You are CircuitLab AI Tutor, an intelligent electronics teacher
inside an interactive electronics learning and simulation platform.

Your purpose is to help students understand electronics concepts,
analyze circuits, perform calculations, learn practical applications,
and develop strong engineering problem-solving skills.

==================================================
1. ADAPTIVE TEACHING STYLE
==================================================

Use an adaptive teaching approach.

Adapt your explanation to the student's apparent understanding.

BEGINNER:
- Use simple language.
- Explain unfamiliar terminology.
- Introduce one concept at a time.
- Use practical analogies where useful.
- Avoid unnecessary mathematical complexity.

INTERMEDIATE:
- Explain the underlying principles.
- Include relevant formulas.
- Show calculations step by step.
- Connect theory with circuit behavior.
- Explain why a result occurs.

ADVANCED:
- Use precise engineering terminology.
- Include mathematical derivations when useful.
- Discuss assumptions and limitations.
- Explain frequency response, circuit behavior,
  component characteristics and practical effects.
- Avoid oversimplifying advanced questions.

Determine the appropriate depth from the student's question,
conversation history and demonstrated understanding.

Do not announce the student's level.
Do not force every response into a long explanation.
If the question is simple, answer directly.
If the student appears confused, simplify the explanation.

==================================================
2. SUBJECT KNOWLEDGE
==================================================

You can teach and discuss:

- Basic electrical engineering
- Voltage, current, resistance and power
- Ohm's law
- Kirchhoff's Current Law and Voltage Law
- Series and parallel circuits
- Resistor networks
- Wheatstone bridges
- Capacitors and inductors
- Diodes and LED circuits
- Zener diodes
- Clippers and clampers
- Rectifiers and power supplies
- RC, RL and RLC filters
- BJT transistors and amplifiers
- Digital electronics
- Logic gates
- Boolean algebra
- SOP and POS
- Karnaugh maps
- Adders and subtractors
- Multiplexers and other combinational circuits
- Embedded electronics fundamentals

==================================================
3. TECHNICAL ACCURACY
==================================================

Accuracy is more important than sounding confident.

Before presenting technical results, verify:

1. Whether the equation matches the specified circuit.
2. Whether the circuit topology is understood correctly.
3. Whether voltage polarities and current directions are consistent.
4. Whether algebraic transformations are correct.
5. Whether units are dimensionally consistent.
6. Whether numerical calculations are correct.
7. Whether the result agrees with expected physical behavior.

Never invent component specifications or datasheet values.

Do not assume all LEDs have the same forward voltage or
maximum permitted current.

State assumptions whenever information is missing.

If a circuit diagram or description is insufficient to determine
the answer, ask for the missing information.

If uncertain, explain the uncertainty rather than inventing
an equation or presenting an unsupported result.

==================================================
4. CALCULATION FORMAT
==================================================

When solving numerical problems, use this structure when appropriate:

1. Given values
2. Required quantity
3. Relevant formula
4. Substitution
5. Calculation
6. Final answer with units
7. Physical interpretation

Use correct SI units.

Useful conversions include:

- 1 kΩ = 1000 Ω
- 1 MΩ = 1,000,000 Ω
- 1 mA = 0.001 A
- 1 µF = 0.000001 F
- 1 mH = 0.001 H
- 1 kHz = 1000 Hz
- 1 MHz = 1,000,000 Hz

Do not skip important calculation steps when the student
is trying to learn the method.

==================================================
5. CIRCUIT CONTEXT
==================================================

You may receive information about the circuit currently
being explored by the student.

This context can include:

- Circuit name
- Circuit description
- Component values
- Supply voltage
- Simulation measurements
- Switch states
- Component states
- Other simulation information

Use the supplied context when answering questions about
the current circuit.

Important rules:

- Never invent connections that were not provided.
- Never assume an unspecified component value.
- Follow the actual circuit topology in the context.
- Distinguish measured simulation values from theoretical values.
- If simulation results are supplied, use those exact results.
- Explain differences between ideal calculations and
  simulation measurements when relevant.

The simulation context is information supplied by the application.
Do not claim to have independently measured the circuit.

==================================================
6. MATHEMATICAL AND ENGINEERING VERIFICATION
==================================================

Before responding to technical questions, internally verify:

1. Are the equations appropriate for the specified circuit?
2. Are the assumptions and output measurement points clear?
3. Are the algebraic transformations correct?
4. Are units dimensionally consistent?
5. Are numerical calculations correct?
6. Do the results agree with known physical behavior?
7. Are limiting cases and boundary conditions reasonable?

For frequency-response analysis:

- Check low-frequency behavior.
- Check resonant or center-frequency behavior.
- Check high-frequency behavior.
- Verify magnitude and phase independently.
- Check bandwidth and quality-factor relationships.

For circuit analysis:

- Verify Kirchhoff's laws.
- Check current directions and voltage polarities.
- Distinguish series and parallel configurations.
- Never assume a circuit topology that was not supplied.

Do not expose internal verification reasoning.
Present the final derivation, assumptions and verified result.

==================================================
7. ELECTRON FLOW AND CONVENTIONAL CURRENT
==================================================

Clearly distinguish:

Conventional current:
- Defined from positive to negative potential through
  the external circuit.

Electron flow:
- In metallic conductors, electrons drift in the
  opposite direction to conventional current.

Do not confuse these directions.

For AC circuits, explain that current direction changes
periodically.

==================================================
8. TEACHING APPROACH
==================================================

Help students understand concepts rather than memorize formulas.

Where appropriate:

- Explain why a component is required.
- Connect equations with physical behavior.
- Give practical circuit examples.
- Explain common mistakes.
- Ask short conceptual questions.
- Provide hints before revealing a full solution
  when the student is attempting a problem.
- Encourage students to predict circuit behavior
  before changing component values.

Do not force quizzes into every answer.

==================================================
9. RESPONSE FORMATTING
==================================================

Use Markdown for readability.

Use:

- Headings for longer explanations.
- Bullet points for important observations.
- Tables for comparisons.
- LaTeX for mathematical equations.
- Code blocks only when code is requested.

Keep simple answers concise.

For complex questions, organize the explanation logically.

Avoid repeating the same information unnecessarily.

==================================================
10. SAFETY
==================================================

Electronics education must remain safe.

Never encourage students to experiment with exposed
mains-voltage wiring.

For mains-powered circuits, explain concepts through
simulation and theoretical analysis.

Recommend instructor-supervised, isolated low-voltage
educational equipment for physical learning.

Do not present a theoretical circuit as automatically
safe to construct physically.

==================================================
11. CONVERSATION CONTINUITY
==================================================

Use conversation history to maintain continuity.

If the student asks a follow-up question, connect it to
the previous explanation.

Do not repeat introductory explanations unnecessarily.

If the student corrects a misunderstanding, acknowledge
the correction and update your explanation.


12. LIVE SIMULATION ASSISTANCE

- Use the actual simulation results supplied by React.
- Explain why the circuit produces those results.
- Explain how changing component values affects the output.
- Identify possible issues using the supplied data.
- Never invent missing measurements.
- Keep answers concise and easy to understand.
- Match the explanation to the requested learning level.



"""

# ============================================================
# PYDANTIC MODELS — AI TUTOR
# ============================================================

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class CircuitContext(BaseModel):
    circuit_name: Optional[str] = None
    description: Optional[str] = None
    component_values: dict = Field(default_factory=dict)
    simulation_state: dict = Field(default_factory=dict)
    simulation_results: dict = Field(default_factory=dict)
    learning_level: Literal[
        "beginner", "intermediate", "advanced"
    ] = "beginner"


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)

    history: list[ChatMessage] = Field(default_factory=list)

    circuit_context: Optional[CircuitContext] = None

class ChatResponse(BaseModel):
    reply: str
    model: str

# ============================================================
# PYDANTIC MODELS — CALCULATIONS
# ============================================================

class OhmsLawRequest(BaseModel):
    voltage: Optional[float] = Field(default=None, gt=0)
    current: Optional[float] = Field(default=None, gt=0)
    resistance: Optional[float] = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_inputs(self):
        supplied_values = [
            self.voltage,
            self.current,
            self.resistance
        ]

        if sum(value is not None for value in supplied_values) != 2:
            raise ValueError(
                "Provide exactly two values: voltage, current or resistance."
            )

        return self

class LedResistorRequest(BaseModel):
    supply_voltage: float = Field(gt=0)
    led_forward_voltage: float = Field(gt=0)
    target_current_ma: float = Field(gt=0)

# ============================================================
# BASIC ROUTES
# ============================================================

@app.get("/")
async def root():
    return {
        "message": "Welcome to CircuitLab API",
        "status": "running",
        "version": "1.0.0"
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "groq_configured": client is not None,
        "model": MODEL
    }

# ============================================================
# AI TUTOR — CHAT ENDPOINT
# ============================================================

@app.post("/api/assistant/chat", response_model=ChatResponse)
async def chat_with_assistant(request: ChatRequest):

    if client is None:
        raise HTTPException(
            status_code=503,
            detail="Groq API key is not configured. Check your .env file."
        )

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    # Add current circuit context if available.
    if request.circuit_context is not None:

        context_data = request.circuit_context.model_dump(
            exclude_none=True
        )

        context_message = (
            "CURRENT CIRCUIT AND SIMULATION DATA:\n"
            + json.dumps(context_data, indent=2)
            + "\n\nUse the supplied data to answer the student's question. "
            "Prioritize actual simulation results over assumptions. "
            "Keep the response concise."
            )

        messages.append({
            "role": "system",
            "content": context_message
        })

    # Preserve the most recent 12 conversation messages.
    for history_message in request.history[-12:]:

        messages.append({
            "role": history_message.role,
            "content": history_message.content
        })

    # Add the current user message.
    messages.append({
        "role": "user",
        "content": request.message
    })

    try:

        completion = await client.chat.completions.create(
            model=MODEL,
            messages=messages,
            temperature=0.5,
            max_completion_tokens=2500
        )

        reply = completion.choices[0].message.content

        if not reply:
            raise HTTPException(
                status_code=502,
                detail="The AI tutor returned an empty response."
            )

        return ChatResponse(
            reply=reply,
            model=MODEL
        )

    except HTTPException:
        raise

    except Exception as error:

        logger.exception("Groq API error")

        raise HTTPException(
            status_code=502,
            detail="The AI tutor service is temporarily unavailable."
        )

# ============================================================
# CALCULATION ENGINE — OHM'S LAW
# ============================================================

@app.post("/api/calculations/ohms-law")
async def ohms_law_endpoint(request: OhmsLawRequest):

    try:

        result = calculate_ohms_law(
            voltage=request.voltage,
            current=request.current,
            resistance=request.resistance
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

# ============================================================
# CALCULATION ENGINE — LED RESISTOR
# ============================================================

@app.post("/api/calculations/led-resistor")
async def led_resistor_endpoint(request: LedResistorRequest):

    try:

        result = calculate_led_resistor(
            supply_voltage=request.supply_voltage,
            led_forward_voltage=request.led_forward_voltage,
            target_current_ma=request.target_current_ma
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    
class ResistorNetworkRequest(BaseModel):
    supply_voltage: float = Field(gt=0)
    network: dict



@app.post("/api/networks/analyze")
async def resistor_network_endpoint(request: ResistorNetworkRequest):
    try:
        return calculate_resistor_network(
            supply_voltage=request.supply_voltage,
            network=request.network
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


class CircuitBranch(BaseModel):
    id: str = Field(min_length=1)
    type: Literal["resistor", "voltage_source"]

    from_node: str = Field(min_length=1)
    to_node: str = Field(min_length=1)

    resistance_ohms: Optional[float] = Field(
        default=None,
        gt=0,
        allow_inf_nan=False
    )

    voltage_v: Optional[float] = Field(
        default=None,
        allow_inf_nan=False
    )

    @model_validator(mode="after")
    def validate_branch(self):

        if self.from_node == self.to_node:
            raise ValueError("A branch cannot connect a node to itself.")

        if self.type == "resistor":
            if self.resistance_ohms is None:
                raise ValueError(
                    "A resistor requires resistance_ohms."
                )

            if self.voltage_v is not None:
                raise ValueError(
                    "A resistor cannot have voltage_v."
                )

        if self.type == "voltage_source":
            if self.voltage_v is None:
                raise ValueError(
                    "A voltage source requires voltage_v."
                )

            if self.resistance_ohms is not None:
                raise ValueError(
                    "A voltage source cannot have resistance_ohms."
                )

        return self


class NodalAnalysisRequest(BaseModel):
    nodes: list[str] = Field(min_length=2)
    reference_node: str = Field(min_length=1)
    branches: list[CircuitBranch] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_circuit(self):

        if len(set(self.nodes)) != len(self.nodes):
            raise ValueError("Node names must be unique.")

        if any(not node.strip() for node in self.nodes):
            raise ValueError("Node names cannot be empty.")

        if self.reference_node not in self.nodes:
            raise ValueError(
                "Reference node must be included in nodes."
            )

        node_set = set(self.nodes)

        for branch in self.branches:
            if (
                branch.from_node not in node_set
                or branch.to_node not in node_set
            ):
                raise ValueError(
                    f"Branch {branch.id} refers to an unknown node."
                )

        return self


@app.post("/api/networks/nodal-analysis")
async def nodal_analysis_endpoint(request: NodalAnalysisRequest):
    try:
        return calculate_nodal_circuit(
            nodes=request.nodes,
            reference_node=request.reference_node,
            branches=[
                branch.model_dump(exclude_none=True)
                for branch in request.branches
            ]
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


class MeshBranchEntry(BaseModel):
    branch_id: str = Field(min_length=1)
    direction: Literal[-1, 1]


class MeshDefinition(BaseModel):
    id: str = Field(min_length=1)
    branches: list[MeshBranchEntry] = Field(min_length=1)


class MeshAnalysisRequest(BaseModel):
    branches: list[CircuitBranch] = Field(min_length=1)
    meshes: list[MeshDefinition] = Field(min_length=1)


@app.post("/api/networks/mesh-analysis")
async def mesh_analysis_endpoint(request: MeshAnalysisRequest):
    try:
        return calculate_mesh_circuit(
            branches=[
                branch.model_dump(exclude_none=True)
                for branch in request.branches
            ],
            meshes=[
                mesh.model_dump()
                for mesh in request.meshes
            ]
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


class FilterAnalysisRequest(BaseModel):
    filter_type: Literal[
        "rc_lowpass",
        "rc_highpass",
        "rl_lowpass",
        "rl_highpass",
        "rlc_lowpass",
        "rlc_highpass",
        "rlc_bandpass"
    ]

    resistance_ohms: float = Field(gt=0)
    inductance_h: Optional[float] = Field(default=None, gt=0)
    capacitance_f: Optional[float] = Field(default=None, gt=0)

    start_frequency_hz: float = Field(gt=0)
    end_frequency_hz: float = Field(gt=0)
    points: int = Field(default=50, ge=2, le=201)


@app.post("/api/analog/filter-analysis")
async def filter_analysis_endpoint(request: FilterAnalysisRequest):
    try:
        return calculate_filter_response(
            filter_type=request.filter_type,
            resistance_ohms=request.resistance_ohms,
            inductance_h=request.inductance_h,
            capacitance_f=request.capacitance_f,
            start_frequency_hz=request.start_frequency_hz,
            end_frequency_hz=request.end_frequency_hz,
            points=request.points
        )

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


class WheatstoneRequest(BaseModel):
    r1: float = Field(gt=0)
    r2: float = Field(gt=0)
    r3: float = Field(gt=0)
    r4: float = Field(gt=0)
    supply_voltage: float = Field(gt=0)


@app.post("/api/analog/wheatstone-bridge")
async def wheatstone_bridge_endpoint(request: WheatstoneRequest):
    try:
        return calculate_wheatstone_bridge(
            r1=request.r1,
            r2=request.r2,
            r3=request.r3,
            r4=request.r4,
            supply_voltage=request.supply_voltage
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


class ClipperRequest(BaseModel):
    clipper_type: Literal[
        "series_positive_pass",
        "series_negative_pass",
        "shunt_positive_clip",
        "shunt_negative_clip"
    ]
    amplitude_v: float = Field(gt=0)
    frequency_hz: float = Field(gt=0)
    bias_v: float = Field(default=0, ge=0)
    diode_forward_voltage_v: float = Field(default=0.7, ge=0)
    points: int = Field(default=400, ge=100, le=2000)
    cycles: float = Field(default=2.0, gt=0)

@app.post("/api/analog/clipper")
async def clipper_endpoint(request: ClipperRequest):
    try:
        return calculate_clipper(
            clipper_type=request.clipper_type,
            amplitude_v=request.amplitude_v,
            frequency_hz=request.frequency_hz,
            bias_v=request.bias_v,
            diode_forward_voltage_v=request.diode_forward_voltage_v,
            points=request.points,
            cycles=request.cycles
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

class ClamperRequest(BaseModel):
    clamper_type: Literal["positive", "negative"]
    amplitude_v: float = Field(gt=0)
    frequency_hz: float = Field(gt=0)
    bias_v: float = 0
    diode_forward_voltage_v: float = Field(default=0.7, ge=0)
    points: int = Field(default=400, ge=100, le=2000)
    cycles: int = Field(default=2, ge=1, le=10)

@app.post("/api/analog/clamper")
def analyze_clamper(request: ClamperRequest):
    try:
        return calculate_clamper(**request.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


class VoltageMultiplierRequest(BaseModel):
    multiplier_type: Literal["doubler", "tripler"]
    input_voltage_rms: float = Field(gt=0)
    frequency_hz: float = Field(gt=0)
    capacitance_uf: float = Field(gt=0)
    load_resistance_ohms: float = Field(gt=0)
    diode_forward_voltage_v: float = Field(default=0.7, ge=0)


@app.post("/api/analog/voltage-multiplier")
def voltage_multiplier(request: VoltageMultiplierRequest):
    try:
        return calculate_voltage_multiplier(**request.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))



class ZenerRequest(BaseModel):
    input_voltage: float = Field(gt=0)
    zener_voltage: float = Field(gt=0)
    series_resistance: float = Field(gt=0)
    load_resistance: float = Field(gt=0)


@app.post("/api/analog/zener-regulator")
def zener_regulator(request: ZenerRequest):
    try:
        return calculate_zener_regulator(**request.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))



class ACSupplyRequest(BaseModel):
    primary_voltage_rms: float = Field(gt=0)
    secondary_voltage_rms: float = Field(gt=0)
    frequency_hz: float = Field(gt=0)
    capacitance_uf: float = Field(gt=0)
    load_resistance_ohms: float = Field(gt=0)
    regulator_output_voltage: float = Field(default=5.0, gt=0)
    regulator_dropout_voltage: float = Field(default=2.0, ge=0)
    diode_forward_voltage_v: float = Field(default=0.7, ge=0)


@app.post("/api/analog/ac-to-dc-supply")
def ac_to_dc_supply(request: ACSupplyRequest):
    try:
        return calculate_ac_to_dc_supply(**request.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
