// =========================================================
// CHAVES DE CONEXÃO DO SUPABASE (PROJETO EXISTENTE)
// =========================================================
const SUPABASE_URL = 'https://vfipuxiiokbezyxcibng.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmaXB1eGlpb2tiZXp5eGNpYm5nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ0NDM4NTksImV4cCI6MjA4MDAxOTg1OX0.bAdfrB70PvgiCZqRsygVdRobDX32MZYfKU-QhYVKzlY'; 
// =========================================================

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Variável global para armazenar temporariamente os dados dos pacientes
let pacientesData = []; 

// Função para mostrar a seção correta e carregar os dados
function mostrarSecao(id) {
    document.querySelectorAll('section').forEach(section => {
        section.style.display = 'none';
    });
    document.getElementById(id).style.display = 'block';

    if (id === 'pacientes') carregarPacientes();
    if (id === 'servicos') carregarServicos();
    if (id === 'agendamentos') {
        carregarAgendamentos();
        carregarDadosParaAgendamento();
    }
}

// ---------------------------------------------------------
// Funções CRUD - Pacientes (Gestão do Histórico JSONB)
// ---------------------------------------------------------

async function cadastrarPaciente(event) {
    event.preventDefault(); 
    const nome = document.getElementById('paciente-nome').value;
    const telefone = document.getElementById('paciente-telefone').value;
    const email = document.getElementById('paciente-email').value;

    // Inicializa historico_json como um array JSON vazio 
    const historico_json = []; 

    const { error } = await supabase
        .from('pacientes') 
        .insert([{ nome, telefone, email, historico_json }]);

    if (error) {
        alert('❌ Erro ao cadastrar paciente: ' + error.message);
    } else {
        alert('✅ Paciente cadastrado com sucesso!');
        document.getElementById('form-paciente').reset(); 
        carregarPacientes(); 
    }
}

async function carregarPacientes() {
    const listaDiv = document.getElementById('lista-pacientes');
    
    // Busca todos os dados, incluindo o JSONB de histórico
    const { data, error } = await supabase
        .from('pacientes')
        .select('*') 
        .order('nome', { ascending: true }); 

    if (error) {
        listaDiv.innerHTML = `<p style="color: red;">Erro ao carregar pacientes: ${error.message}</p>`;
        return;
    }

    pacientesData = data; // Armazena globalmente
    
    if (data.length === 0) {
        listaDiv.innerHTML = '<p>Nenhum paciente cadastrado ainda.</p>';
        return;
    }

    listaDiv.innerHTML = data.map(p => {
        const totalNotas = p.historico_json ? p.historico_json.length : 0;
        return `<div class="item-lista">
            <div>
                <strong>${p.nome}</strong> | Tel: ${p.telefone} | Notas de Histórico: ${totalNotas}
            </div>
            <div class="actions-group">
                <button onclick="gerenciarHistorico('${p.id}', '${p.nome}')" class="main-action-btn" style="background-color: #007bff;">Histórico (${totalNotas})</button>
                <button onclick="excluirItem('pacientes', '${p.id}', '${p.nome}')" class="icon-btn delete-btn">🗑️</button>
            </div>
        </div>`;
    }).join('');
}


// Função CENTRAL para Adicionar/Remover Notas do Histórico (JSONB)
async function gerenciarHistorico(pacienteId, pacienteNome) {
    const paciente = pacientesData.find(p => p.id === pacienteId);
    if (!paciente) return;
    
    let notasAtuais = paciente.historico_json || [];
    let acao;

    do {
        // Exibe lista de histórico atual
        const lista = notasAtuais.map(n => `[${n.data}] ${n.nota}`).join('\n');
        
        acao = prompt(
            `Gerenciar Histórico de ${pacienteNome}:\n\n` + 
            `NOTAS ATUAIS (${notasAtuais.length}):\n${lista || "Nenhuma nota cadastrada."}\n\n` +
            `Opções:\n1. Adicionar Nova Nota\n2. Remover Nota (pelo número de ordem)\n3. Sair`
        );
        
        if (acao === '1') {
            const nota = prompt("Digite a nova anotação/procedimento:");
            if (nota) {
                // Simples ID baseado no timestamp
                const novaNota = { id: Date.now(), data: new Date().toLocaleDateString('pt-BR'), nota: nota }; 
                notasAtuais.push(novaNota);
                alert(`✅ Nota adicionada.`);
            }
        } else if (acao === '2') {
            // O usuário deve digitar o índice na lista (1, 2, 3...)
            const indice = parseInt(prompt("Digite o número de ordem da nota para remover (1, 2, 3...):")) - 1;
            
            if (!isNaN(indice) && indice >= 0 && indice < notasAtuais.length) {
                notasAtuais.splice(indice, 1); // Remove 1 elemento no índice
                alert(`✅ Nota removida, lista atualizada.`);
            } else {
                alert("Índice inválido.");
            }
        }
        
    } while (acao === '1' || acao === '2');

    // Salva a lista atualizada no banco de dados (UPDATE)
    const { error } = await supabase
        .from('pacientes')
        .update({ historico_json: notasAtuais }) 
        .eq('id', pacienteId);

    if (error) {
        alert('❌ Erro ao atualizar histórico: ' + error.message);
    } else {
        alert('✅ Histórico salvo com sucesso!');
        carregarPacientes(); // Recarrega a lista
    }
}


// ---------------------------------------------------------
// Funções CRUD - Serviços
// ---------------------------------------------------------

async function cadastrarServico(event) {
    event.preventDefault(); 
    const nome = document.getElementById('servico-nome').value;
    const preco = parseFloat(document.getElementById('servico-preco').value);
    const duracao_minutos = parseInt(document.getElementById('servico-duracao').value);

    const { error } = await supabase
        .from('servicos')
        .insert([{ nome, preco, duracao_minutos }]);

    if (error) {
        alert('❌ Erro ao cadastrar procedimento: ' + error.message);
    } else {
        alert('✅ Procedimento cadastrado com sucesso!');
        document.getElementById('form-servico').reset(); 
        carregarServicos(); 
    }
}

async function carregarServicos() {
    const listaDiv = document.getElementById('lista-servicos');
    
    const { data, error } = await supabase
        .from('servicos')
        .select('*')
        .order('nome', { ascending: true }); 

    if (error) {
        listaDiv.innerHTML = `<p style="color: red;">Erro ao carregar procedimentos: ${error.message}</p>`;
        return;
    }

    if (data.length === 0) {
        listaDiv.innerHTML = '<p>Nenhum procedimento cadastrado ainda.</p>';
        return;
    }

    listaDiv.innerHTML = data.map(s => 
        `<div class="item-lista">
            <div>
                <strong>${s.nome}</strong> - R$ ${s.preco.toFixed(2)} 
                <small>(Duração: ${s.duracao_minutos} min)</small>
            </div>
            <button onclick="excluirItem('servicos', '${s.id}', '${s.nome}')" class="icon-btn delete-btn">🗑️</button>
        </div>`
    ).join('');
}


// ---------------------------------------------------------
// Funções CRUD - Agendamentos
// ---------------------------------------------------------

// Função utilitária para carregar Pacientes e Serviços
async function carregarDadosParaAgendamento() {
    const pacienteSelect = document.getElementById('agendamento-paciente-id');
    const servicoSelect = document.getElementById('agendamento-servico-id');

    // Carrega Pacientes
    const { data: pacientes, error: errPacientes } = await supabase.from('pacientes').select('id, nome').order('nome', { ascending: true });
    
    if (!errPacientes) {
        pacienteSelect.innerHTML = '<option value="">Selecione o Paciente</option>' + 
            pacientes.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    }

    // Carrega Serviços
    const { data: servicos, error: errServicos } = await supabase.from('servicos').select('id, nome').order('nome', { ascending: true });
    if (!errServicos) {
        servicoSelect.innerHTML = '<option value="">Selecione o Procedimento</option>' +
            servicos.map(s => `<option value="${s.id}">${s.nome}</option>`).join('');
    }
}


async function cadastrarAgendamento(event) {
    event.preventDefault();

    const paciente_id = document.getElementById('agendamento-paciente-id').value;
    const servico_id = document.getElementById('agendamento-servico-id').value;
    const data_hora = document.getElementById('agendamento-data-hora').value;
    const observacoes_consulta = document.getElementById('agendamento-observacoes').value; 

    const { error } = await supabase
        .from('agendamentos')
        .insert([{ 
            paciente_id,
            servico_id,
            data_hora,
            observacoes_consulta,
            status: 'Agendado'
        }]);

    if (error) {
        alert('❌ Erro ao registrar agendamento: ' + error.message);
    } else {
        alert('✅ Agendamento registrado com sucesso!');
        document.getElementById('form-agendamento').reset();
        carregarAgendamentos();
        document.getElementById('form-agendamento').style.display = 'none';
        document.getElementById('btn-show-agendamento-form').textContent = 'Registrar Nova Consulta';
    }
}

async function carregarAgendamentos() {
    const listaDiv = document.getElementById('lista-agendamentos');
    
    // Select que busca dados de 3 tabelas (agendamentos, pacientes e serviços) de uma vez
    const { data, error } = await supabase
        .from('agendamentos')
        .select(`
            id, data_hora, status, observacoes_consulta,
            pacientes (nome, telefone),
            servicos (nome, preco)
        `)
        .order('data_hora', { ascending: true });

    if (error) {
        listaDiv.innerHTML = `<p style="color: red;">Erro ao carregar agenda: ${error.message}</p>`;
        return;
    }

    if (data.length === 0) {
        listaDiv.innerHTML = '<p>Nenhum agendamento futuro encontrado.</p>';
        return;
    }
    
    listaDiv.innerHTML = data.map(ag => {
        const dataFormatada = new Date(ag.data_hora).toLocaleString('pt-BR');
        const statusClass = `status-${ag.status.toLowerCase()}`;
        const precoFormatado = ag.servicos ? `R$ ${ag.servicos.preco.toFixed(2)}` : 'N/A';
        const pacienteNome = ag.pacientes ? ag.pacientes.nome : 'Paciente Removido';
        const servicoNome = ag.servicos ? ag.servicos.nome : 'Procedimento Removido';
        
        return `<div class="item-lista">
            <div>
                <strong>${dataFormatada}</strong> (${ag.status}) - **Procedimento:** ${servicoNome} (${precoFormatado})<br>
                **Paciente:** ${pacienteNome} | **Obs:** ${ag.observacoes_consulta || 'Nenhuma'}<br>
            </div>
            <div class="actions-group">
                <div class="${statusClass} status-tag">${ag.status}</div>
                <button onclick="mudarStatusAgendamento('${ag.id}', 'Concluído')">✅</button>
                <button onclick="mudarStatusAgendamento('${ag.id}', 'Cancelado')">❌</button>
                <button onclick="excluirItem('agendamentos', '${ag.id}', 'Agendamento ${ag.id}')" class="icon-btn delete-btn">🗑️</button>
            </div>
        </div>`;
    }).join('');
}

async function mudarStatusAgendamento(id, novoStatus) {
    if (!confirm(`Tem certeza que deseja mudar o status do agendamento para ${novoStatus}?`)) {
        return;
    }
    
    const { error } = await supabase
        .from('agendamentos')
        .update({ status: novoStatus })
        .eq('id', id); 

    if (error) {
        alert(`❌ Erro ao mudar status: ${error.message}`);
    } else {
        carregarAgendamentos();
    }
}


// ---------------------------------------------------------
// Funções Utilitárias Gerais
// ---------------------------------------------------------

async function excluirItem(tabela, id, nome) {
    if (!confirm(`Tem certeza que deseja EXCLUIR permanentemente "${nome}" da tabela ${tabela}?`)) {
        return;
    }

    const { error } = await supabase
        .from(tabela)
        .delete()
        .eq('id', id);

    if (error) {
        alert(`❌ Erro ao excluir item de ${tabela}: ${error.message}.`);
    } else {
        // Recarrega a seção atual
        const currentSection = document.querySelector('section[style="display: block;"]').id;
        mostrarSecao(currentSection); 
    }
}


// ---------------------------------------------------------
// Inicialização
// ---------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
    // Adiciona Listeners de Formulários
    document.getElementById('form-paciente').addEventListener('submit', cadastrarPaciente);
    document.getElementById('form-servico').addEventListener('submit', cadastrarServico);
    document.getElementById('form-agendamento').addEventListener('submit', cadastrarAgendamento);
    
    // Listener para mostrar/esconder o formulário de agendamento
    document.getElementById('btn-show-agendamento-form').addEventListener('click', () => {
        const form = document.getElementById('form-agendamento');
        const isVisible = form.style.display === 'block';
        
        form.style.display = isVisible ? 'none' : 'block';
        document.getElementById('btn-show-agendamento-form').textContent = isVisible ? 'Registrar Nova Consulta' : 'Ocultar Formulário';

        if (!isVisible) carregarDadosParaAgendamento(); 
    });

    // Inicia o sistema na seção Agenda
    mostrarSecao('agendamentos'); 
});