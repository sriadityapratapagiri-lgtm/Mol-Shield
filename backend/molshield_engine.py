from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, transpile
from qiskit_aer import AerSimulator

def run_realtime_shield():
    # 1. SETUP REGISTERS
    # 3 Qubits hold our molecular data, 2 Qubits act as our "Shield" (Syndrome check)
    data = QuantumRegister(3, 'data')
    syndrome = QuantumRegister(2, 'shield')
    
    # Classical registers to hold our mid-circuit syndrome readings and final output
    syn_c = ClassicalRegister(2, 'syn_measure')
    out_c = ClassicalRegister(3, 'output')
    
    qc = QuantumCircuit(data, syndrome, syn_c, out_c)

    # 2. ENCODING (Setting the target energy state to |1>)
    qc.x(data[0]) 
    qc.cx(data[0], data[1])
    qc.cx(data[0], data[2])
    qc.barrier()

    # 3. THE PROBLEM: NOISE INJECTION
    # We intentionally flip Qubit 1 to simulate a thermal error hitting the hardware
    print("[System] Simulating decoherence... Error injected on Qubit 1.")
    qc.x(data[1]) 
    qc.barrier()

    # 4. THE SOLUTION: SYNDROME EXTRACTION
    # We entangle the data with the shield qubits to check for parity (errors)
    qc.cx(data[0], syndrome[0])
    qc.cx(data[1], syndrome[0])
    
    qc.cx(data[1], syndrome[1])
    qc.cx(data[2], syndrome[1])
    
    # Measure the shield (syndrome) qubits IN REAL TIME
    qc.measure(syndrome[0], syn_c[0])
    qc.measure(syndrome[1], syn_c[1])
    qc.barrier()

    # 5. REAL-TIME CORRECTION (Modern Qiskit 1.0+ Syntax)
    # The quantum computer reads the classical bits and applies gates instantly
    
    # If syn_c is '01' (Decimal 1): Error is on Qubit 0
    with qc.if_test((syn_c, 1)):
        qc.x(data[0])
    
    # If syn_c is '11' (Decimal 3): Error is on Qubit 1
    with qc.if_test((syn_c, 3)):
        qc.x(data[1])
    
    # If syn_c is '10' (Decimal 2): Error is on Qubit 2
    with qc.if_test((syn_c, 2)):
        qc.x(data[2])
        
    qc.barrier()

    # 6. FINAL MEASUREMENT
    qc.measure(data, out_c)
    
    # 7. EXECUTE ON SIMULATOR
    sim = AerSimulator()
    compiled_circuit = transpile(qc, sim)
    
    # We only need 1 shot to prove it works perfectly
    result = sim.run(compiled_circuit, shots=1).result()
    counts = result.get_counts()
    
    return counts, qc

if __name__ == "__main__":
    print("\n🛡️ Initiating MolShield Real-Time Syndrome Decoder...")
    
    final_state, circuit = run_realtime_shield()
    
    # Format the output for the terminal
    for key in final_state.keys():
        # Qiskit outputs as "output_bits syn_measure_bits"
        output_bits, syndrome_bits = key.split(" ") 
        
        print("\n--- RESULTS ---")
        print(f"Error Signature Detected (Syndrome): {syndrome_bits}")
        print(f"Final Data State Recovered: {output_bits}")
        
        if output_bits == "111":
            print("✅ Status: SUCCESS. Real-time correction recovered the ground state.")
        else:
            print("❌ Status: FAILED. Unrecoverable decoherence.")
    print("-----------------\n")
