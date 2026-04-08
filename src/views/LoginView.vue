<template>
  <div class="login-page">
    <div class="login-card">
      <div class="logo-container">
        <div class="logo-shine-wrapper">
          <img src="/logo.png" alt="职面未来" class="login-logo" />
          <div class="shine-effect"></div>
        </div>
      </div>
      <form class="form" @submit.prevent="handleLogin">
        <input
          class="input-field"
          v-model="form.username"
          placeholder="用户名"
          required
        />
        <input
          class="input-field"
          v-model="form.password"
          type="password"
          placeholder="密码"
          required
        />
        <!-- 验证码 -->
        <div class="captcha-row">
          <input
            class="input-field captcha-input"
            v-model="form.captcha"
            type="text"
            placeholder="验证码"
            maxlength="4"
            required
          />
          <div class="captcha-box" @click="refreshCaptcha" title="点击刷新">
            <canvas ref="captchaCanvas" width="100" height="40"></canvas>
          </div>
        </div>
        <!-- 条款同意 -->
        <div class="agreement-section">
          <label class="checkbox-wrapper">
            <input type="checkbox" v-model="agreedAll" class="checkbox-input">
            <span class="checkbox-custom"></span>
            <span class="checkbox-label">
              我已阅读并同意
              <span class="link-text" @click.prevent="showTermsModal = true">《登录条款》</span>
              及
              <span class="link-text" @click.prevent="showPrivacyModal = true">《隐私政策》</span>
            </span>
          </label>
        </div>

        <button
          class="login-button"
          type="submit"
          :disabled="!agreedAll"
          :class="{ 'disabled': !agreedAll }"
        >
          登录
        </button>
      </form>

      <!-- 登录条款弹窗 -->
      <Teleport to="body">
        <div v-if="showTermsModal" class="modal-overlay" @click="showTermsModal = false">
          <div class="modal-content terms-modal" @click.stop>
            <div class="modal-header">
              <h3>登录条款</h3>
              <button class="close-btn" @click="showTermsModal = false">×</button>
            </div>
            <div class="modal-body">
              <div class="terms-text">
                <h4>职面未来 · 用户登录与使用条款</h4>
                <p class="version">生效日期：2026年04月04日 版本：V1.6</p>

                <h5>一、服务性质声明</h5>
                <p>本平台全称为"职面未来"就业模拟系统，是一款面向高校师生的<strong>教学模拟实训平台</strong>（以下简称"本平台"）。</p>
                <p><strong>重要声明</strong>：本平台内所有岗位发布、简历投递、面试考核、成绩评定等环节均为模拟教学活动设计与安排，<strong>不构成任何真实劳动关系、招聘服务或就业推荐</strong>。平台中的企业名称、岗位描述、薪资待遇等信息均为教学场景设定，不代表任何真实用人单位的真实需求或承诺。</p>
                <p>本平台旨在帮助学生了解就业流程、提升求职技能、积累面试经验，所有参与方均应在清晰的"模拟"认知下使用平台服务。用户不得将本平台用于任何商业目的、真实就业中介或其他非教学用途。</p>

                <h5>二、账号注册与管理</h5>
                <p><strong>（一）账号创建</strong></p>
                <p>本平台采用邀请注册制，用户账号由系统管理员或授权教师统一创建分配。学生用户的登录账号通常为学校统一学号，教师及面试官账号由管理员手动创建。用户无需自行注册，但首次登录后须按系统要求修改初始密码。</p>
                <p><strong>（二）账号安全责任</strong></p>
                <p>用户对账号安全承担全部责任，包括但不限于：</p>
                <ul>
                  <li>设置强密码（建议包含大小写字母、数字和特殊字符，长度不少于8位）</li>
                  <li>定期更换密码，建议每学期至少更换一次</li>
                  <li>不在公共电脑或设备上保存登录状态</li>
                  <li>不向任何人透露账号密码，包括自称管理员、教师或平台工作人员</li>
                  <li>退出登录时及时关闭浏览器</li>
                </ul>
                <p><strong>（三）账号使用规范</strong></p>
                <p>账号仅限本人使用，严格禁止以下行为：</p>
                <ul>
                  <li>借用、转让、出租、出售账号给他人使用</li>
                  <li>使用他人账号登录或操作</li>
                  <li>注册多个账号进行规避限制、刷分或其他违规操作</li>
                  <li>账号共享或多设备同时登录（同一账号同一时间段仅限一人使用）</li>
                </ul>
                <p><strong>（四）账号异常处理</strong></p>
                <p>如用户发现账号存在异常登录、密码泄露、未经授权的操作记录等情况，应立即：</p>
                <ul>
                  <li>修改密码</li>
                  <li>联系系统管理员</li>
                  <li>保留相关证据</li>
                </ul>
                <p>因用户未妥善保管密码或违反账号使用规范导致的损失，由用户自行承担责任。</p>

                <h5>三、用户行为规范</h5>
                <p><strong>（一）信息真实性要求</strong></p>
                <p>用户在平台上传的所有信息须遵循真实性、准确性、合法性原则：</p>
                <ul>
                  <li>简历内容须为本人真实信息，不得伪造学历、工作经历、技能证书等内容</li>
                  <li>不得上传涉及他人隐私的信息或未经授权的照片、证件</li>
                  <li>不得上传反动、暴力、色情、赌博、诈骗等违法内容</li>
                  <li>不得上传侵犯他人知识产权（包括但不限于专利、商标、著作权）的材料</li>
                  <li>不得上传含有病毒、木马、恶意链接的文件</li>
                </ul>
                <p><strong>（二）禁止行为</strong></p>
                <p>严格禁止以下干扰平台正常运行或破坏平台秩序的行为：</p>
                <ul>
                  <li>使用自动化脚本、机器人程序或批量操作工具</li>
                  <li>恶意刷分、刷投递次数或刷其他数据指标</li>
                  <li>尝试绕过系统限制、访问未授权功能或数据</li>
                  <li>进行SQL注入、XSS跨站脚本等网络攻击</li>
                  <li>扫描、探测平台系统漏洞</li>
                  <li>对平台数据库进行未授权访问或数据窃取</li>
                  <li>删除、修改、篡改平台数据或系统文件</li>
                  <li>干扰其他用户正常使用平台服务</li>
                  <li>发布虚假岗位信息或冒充用人单位</li>
                  <li>利用平台进行真实招聘、求职中介或商业活动</li>
                </ul>
                <p><strong>（三）简历上传规范</strong></p>
                <ul>
                  <li>仅支持PDF格式文件上传</li>
                  <li>文件大小限制为10MB以内</li>
                  <li>上传过程中不得关闭或刷新页面</li>
                  <li>每人仅保留一份最新简历（上传新简历将自动覆盖旧简历）</li>
                  <li>简历中不得包含敏感个人信息（如身份证号详细、银行卡号等）</li>
                </ul>

                <h5>四、平台服务内容与规则</h5>
                <p><strong>（一）核心服务功能</strong></p>
                <p>本平台提供以下核心教学服务功能：</p>
                <ul>
                  <li><strong>简历管理</strong>：上传、编辑、删除个人简历；查看简历AI评分及改进建议</li>
                  <li><strong>岗位浏览</strong>：查看平台发布的模拟岗位信息，包括企业介绍、岗位要求、薪资待遇等</li>
                  <li><strong>岗位投递</strong>：向意向岗位投递简历，查看投递状态</li>
                  <li><strong>简历审核</strong>：教师对投递简历进行复核，给出审核意见</li>
                  <li><strong>模拟面试</strong>：通过简历审核后，参与模拟面试环节</li>
                  <li><strong>成绩查询</strong>：查看简历评分、面试评分及综合成绩</li>
                  <li><strong>数据分析</strong>：查看个人实训报告、成绩趋势分析等</li>
                </ul>
                <p><strong>（二）投递规则说明</strong></p>
                <ul>
                  <li>每名学生最多同时持有5个有效投递记录</li>
                  <li>已通过审核的投递记录不可撤回</li>
                  <li>岗位招满后该岗位自动关闭投递</li>
                  <li>同一岗位每人仅限投递一次</li>
                  <li>投递记录不可删除，作为实训日志保留</li>
                </ul>
                <p><strong>（三）成绩评定规则</strong></p>
                <p>综合成绩由以下部分构成：</p>
                <ul>
                  <li><strong>简历评分（占比30%）</strong>：由AI系统根据简历内容、结构、相关性等因素自动评分，满分100分，最终按30%计入综合成绩</li>
                  <li><strong>模拟面试成绩（占比70%）</strong>：由面试官/教师根据面试表现评分，满分100分，最终按70%计入综合成绩</li>
                  <li><strong>综合成绩计算公式</strong>：综合成绩 = 简历得分 × 30% + 面试得分 × 70%</li>
                </ul>
                <p>面试评分维度包括：表达能力（满分20分）、专业知识（满分30分）、应变能力（满分30分）、职业素养（满分20分）。</p>

                <h5>五、数据使用与隐私保护</h5>
                <p><strong>（一）数据使用说明</strong></p>
                <p>用户在平台使用过程中产生的数据，其所有权归属说明如下：</p>
                <ul>
                  <li>用户上传的简历内容归用户本人所有，但授权平台在教学范围内使用</li>
                  <li>用户在平台的实训记录、操作日志由平台系统自动记录，归平台所有</li>
                  <li>成绩数据用于教学评估，归学校和平台共同管理</li>
                  <li>平台有权对脱敏后的数据进行教学研究和改进分析使用</li>
                </ul>
                <p><strong>（二）隐私保护承诺</strong></p>
                <p>平台承诺按照《隐私政策》保护用户个人信息安全，详细说明请参阅本平台的《隐私政策》文档。平台不会主动向任何第三方出售、转让或泄露用户个人信息。</p>

                <h5>六、服务变更与中断</h5>
                <p><strong>（一）服务调整</strong></p>
                <p>平台保留以下服务调整权利：</p>
                <ul>
                  <li>调整、升级、优化平台功能模块</li>
                  <li>修改平台界面设计、交互流程</li>
                  <li>调整投递规则、成绩计算方式等业务规则</li>
                  <li>限制或关闭特定功能模块</li>
                  <li>调整用户权限和角色类型</li>
                </ul>
                <p>上述调整将通过平台公告、系统通知等方式告知用户。因规则调整导致用户需要重新操作或调整策略的，平台将提供必要的引导和说明。</p>
                <p><strong>（二）服务中断</strong></p>
                <p>在以下情况下，平台可能暂停或终止服务，且不承担违约责任：</p>
                <ul>
                  <li>系统例行维护、升级或故障修复</li>
                  <li>网络故障、电力中断等不可抗力因素</li>
                  <li>遭受黑客攻击、病毒入侵、系统漏洞利用等安全事件</li>
                  <li>法律法规或政策调整要求</li>
                  <li>学校教学安排调整</li>
                </ul>
                <p>因上述原因导致用户无法正常使用平台服务，或造成数据丢失的，平台将积极采取措施恢复服务，但不承担赔偿责任。</p>

                <h5>七、违规处理与处罚</h5>
                <p>用户违反本条款及相关平台规则时，平台有权采取以下处罚措施：</p>
                <ul>
                  <li><strong>警告</strong>：口头或书面警告，要求用户停止违规行为</li>
                  <li><strong>限制功能</strong>：暂时冻结用户部分功能权限</li>
                  <li><strong>清除数据</strong>：清除用户在平台的违规数据（如虚假简历、刷分记录等）</li>
                  <li><strong>成绩处理</strong>：对通过违规行为获取的成绩不予认可，成绩作废</li>
                  <li><strong>账号封禁</strong>：临时或永久封禁违规账号</li>
                  <li><strong>追究责任</strong>：对于严重违规或涉嫌违法的行为，移交相关部门处理</li>
                </ul>
                <p>处罚措施的轻重将根据违规行为的性质、情节、后果等因素综合确定。</p>

                <h5>八、知识产权保护</h5>
                <p><strong>（一）平台知识产权</strong></p>
                <p>本平台系统界面、功能模块、程序代码、数据库结构、设计方案等知识产权归平台开发者所有，受中华人民共和国著作权法、专利法等法律法规保护。</p>
                <p>用户不得有下列行为：</p>
                <ul>
                  <li>复制、修改、反编译、反向工程平台系统</li>
                  <li>擅自传播平台系统或相关内容</li>
                  <li>利用平台技术漏洞牟利或损害平台利益</li>
                  <li>注册与平台相关域名或商标混淆的域名、账号</li>
                </ul>
                <p><strong>（二）用户内容版权</strong></p>
                <p>用户上传至平台的简历等内容，其版权归用户本人所有。用户授予平台在教学范围内的使用权，包括存储、展示、分析等。</p>

                <h5>九、免责声明</h5>
                <p>在法律允许的最大范围内，平台及开发者对以下情况不承担责任：</p>
                <ul>
                  <li>用户因密码保管不善、账号共享、设备丢失等自身原因导致的损失</li>
                  <li>用户因违反本条款或平台规则导致的损失</li>
                  <li>因网络传输延迟、设备故障、浏览器兼容性问题等导致的操作失败或数据错误</li>
                  <li>第三方（包括但不限于网络服务商、硬件供应商）原因导致的服务中断</li>
                  <li>用户因使用平台服务而产生的任何直接或间接损失，包括但不限于机会损失、数据损失、商业损失</li>
                  <li>平台中第三方广告、宣传内容或外部链接的准确性、合法性、真实性</li>
                </ul>

                <h5>十、条款修订与通知</h5>
                <p>本条款可能根据法律法规变化、教学需要或平台发展需要进行修订。条款修订后：</p>
                <ul>
                  <li>修订版本将在平台显著位置公告，并注明生效日期</li>
                  <li>如修订内容涉及用户重大权益，平台将提前通知用户</li>
                  <li>用户继续使用平台服务视为接受修订后的条款</li>
                  <li>用户如不同意修订内容，可联系管理员处理账号</li>
                </ul>

                <h5>十一、其他约定</h5>
                <p><strong>（一）法律适用</strong></p>
                <p>本条款的订立、执行和解释均适用中华人民共和国法律，并根据中华人民共和国法律进行解释。</p>
                <p><strong>（二）争议解决</strong></p>
                <p>因本条款或平台服务引起的任何争议，双方应首先友好协商解决；协商不成的，任一方可向平台管理者所在地有管辖权的人民法院提起诉讼。</p>
                <p><strong>（三）可分割性</strong></p>
                <p>如本条款任何条款被认定为无效、非法或不可执行，该条款应在法律允许的范围内尽可能保持其原有意图，其他条款继续有效。</p>
                <p><strong>（四）完整性</strong></p>
                <p>本条款（包括正文及可能另行发布的附件、规则、说明等）构成用户与平台之间关于平台使用的完整协议，取代双方此前任何口头或书面的相关协议。</p>

                <h5>十二、用户确认</h5>
                <p>用户登录并使用本平台，即表示已：</p>
                <ul>
                  <li>阅读并理解本条款的全部内容</li>
                  <li>同意接受本条款的约束</li>
                  <li>承诺遵守本条款及相关平台规则</li>
                  <li>确认平台性质为教学模拟系统，非真实招聘或就业服务</li>
                </ul>

                <p class="footer-text">职面未来系统开发者 · 2026年4月4日</p>
              </div>
            </div>
          </div>
        </div>
      </Teleport>

      <!-- 隐私政策弹窗 -->
      <Teleport to="body">
        <div v-if="showPrivacyModal" class="modal-overlay" @click="showPrivacyModal = false">
          <div class="modal-content terms-modal" @click.stop>
            <div class="modal-header">
              <h3>隐私政策</h3>
              <button class="close-btn" @click="showPrivacyModal = false">×</button>
            </div>
            <div class="modal-body">
              <div class="terms-text">
                <h4>职面未来 · 隐私政策</h4>
                <p class="version">生效日期：2026年04月04日 版本号：V1.3</p>

                <h5>一、前言与适用范围</h5>
                <p>本隐私政策（以下简称"本政策"）是"职面未来"就业模拟系统（以下简称"本平台"或"我们"）关于收集、使用、存储、保护及共享用户个人信息的完整说明。本政策适用于所有访问、注册、使用本平台服务的用户（包括但不限于学生用户、教师用户、面试官用户及管理员用户），并作为《用户登录与使用条款》的重要补充。</p>
                <p>请您在使用本平台之前仔细阅读并充分理解本政策的全部内容。如对本政策有任何疑问，请按照本政策末尾提供的联系方式与我们联系。您继续使用本平台即表示您已阅读、理解并同意接受本政策的全部条款约束。</p>
                <p><strong>重要提示</strong>：本平台为<strong>教学模拟实训系统</strong>，所有岗位发布、简历投递、面试考核等环节均为虚拟教学活动。您在平台上传的所有个人信息仅用于教学目的，不会用于任何商业用途或对外提供。</p>

                <h5>二、我们收集的个人信息</h5>
                <p>为了向您提供完整的教学模拟服务功能，我们需要在以下业务环节中收集您的个人信息。我们将根据信息的类型和使用目的进行分类说明：</p>

                <p><strong>（一）账号与身份认证信息</strong></p>
                <ul>
                  <li><strong>用户名/学号</strong>：用于系统登录和身份识别的唯一标识符</li>
                  <li><strong>登录密码</strong>：经单向加密哈希处理后存储，无法逆向解密</li>
                  <li><strong>角色类型</strong>：学生、教师、面试官或管理员，决定系统权限范围</li>
                  <li><strong>初始密码记录</strong>：首次分配时的临时密码，用于账号找回和安全审计</li>
                  <li><strong>密码修改状态标记</strong>：记录用户是否已修改过初始密码</li>
                </ul>

                <p><strong>（二）个人基本信息</strong></p>
                <ul>
                  <li><strong>真实姓名</strong>：用于成绩单、实训报告等正式文档显示</li>
                  <li><strong>班级/专业</strong>：用于分组管理、教学统计和分析</li>
                  <li><strong>联系电话</strong>：用于紧急情况下的账号找回或教学通知</li>
                  <li><strong>电子邮箱</strong>：用于接收系统通知或辅助找回账号</li>
                  <li><strong>学校名称</strong>：记录所属教育机构信息</li>
                  <li><strong>专业技能标签</strong>：用户自填的技能描述，用于AI匹配分析</li>
                </ul>

                <p><strong>（三）简历及相关材料信息</strong></p>
                <ul>
                  <li><strong>PDF简历文件</strong>：您上传的个人求职简历完整文档</li>
                  <li><strong>简历解析文本</strong>：系统自动提取的简历文字内容，包含但不限于：
                    <ul style="margin-left: 15px; margin-top: 3px;">
                      <li>教育背景（学校、专业、学历层次、就读时间等）</li>
                      <li>工作/实习经历（公司名称、职位、工作内容、工作时间等）</li>
                      <li>项目经历（项目名称、角色、项目描述、成果等）</li>
                      <li>技能证书（语言等级证书、职业资格证、技术能力等）</li>
                      <li>自我评价与求职意向</li>
                    </ul>
                  </li>
                  <li><strong>简历评分结果</strong>：AI系统根据简历质量给出的各项评分</li>
                  <li><strong>简历修改历史</strong>：记录简历是否被手动调整及其调整原因</li>
                </ul>

                <p><strong>（四）学习行为与操作记录</strong></p>
                <ul>
                  <li><strong>岗位浏览记录</strong>：查看过的岗位列表、浏览时间</li>
                  <li><strong>投递记录详情</strong>：投递的岗位、投递时间、审核状态、审核结果</li>
                  <li><strong>面试安排记录</strong>：被分配给哪位面试官、面试时间安排</li>
                  <li><strong>页面访问日志</strong>：访问的功能模块、停留时间、操作频率</li>
                  <li><strong>登录日志</strong>：登录时间、IP地址、设备信息、登录结果（成功/失败）</li>
                </ul>

                <p><strong>（五）考核与成绩数据</strong></p>
                <ul>
                  <li><strong>简历AI初评分数</strong>：满分100分，由AI模型自动评定</li>
                  <li><strong>教师复核意见</strong>：教师对简历的审核结论和建议</li>
                  <li><strong>面试分项得分</strong>：表达能力、专业知识、应变能力、职业素养四维度得分</li>
                  <li><strong>面试总分</strong>：四维度得分之和，满分100分</li>
                  <li><strong>面试评语</strong>：面试官/教师的书面评价（含AI生成评语和人工编辑部分）</li>
                  <li><strong>综合成绩</strong>：按公式计算的最终成绩</li>
                  <li><strong>AI反馈建议</strong>：基于整体表现生成的改进建议</li>
                  <li><strong>排名信息</strong>：在班级或年级中的相对位置（如适用）</li>
                </ul>

                <p><strong>（六）技术性信息</strong></p>
                <ul>
                  <li><strong>设备信息</strong>：浏览器类型、操作系统版本、屏幕分辨率</li>
                  <li><strong>网络信息</strong>：IP地址（用于安全检测和地理位置分析）</li>
                  <li><strong>Cookie及本地存储</strong>：用于保持登录状态和界面偏好设置</li>
                </ul>

                <h5>三、信息的使用目的与规则</h5>
                <p>我们严格遵循"最小必要原则"，仅在实现以下合法、正当、必要的业务目的时使用您的个人信息：</p>

                <p><strong>（一）身份认证与安全管理</strong></p>
                <ul>
                  <li>验证用户身份，防止未授权访问</li>
                  <li>执行密码强度检查和安全策略</li>
                  <li>监测异常登录行为，防范账号盗用</li>
                  <li>记录操作日志，支持安全事件追溯</li>
                  <li>实施访问权限控制，确保数据隔离</li>
                </ul>

                <p><strong>（二）核心教学服务</strong></p>
                <ul>
                  <li>接收、解析、存储您的PDF简历文件</li>
                  <li>调用AI模型对简历进行智能评分和优化建议</li>
                  <li>将您的简历展示给有评审权限的教师或面试官</li>
                  <li>组织模拟面试流程，记录面试评分</li>
                  <li>计算综合成绩，生成成绩单和实训报告</li>
                  <li>将简历与模拟岗位进行匹配度分析和推荐</li>
                  <li>保存您的投递记录和状态变更历史</li>
                </ul>

                <p><strong>（三）教学统计与分析</strong></p>
                <ul>
                  <li>汇总班级/年级的整体成绩分布</li>
                  <li>分析简历质量和面试表现的共性趋势</li>
                  <li>评估教学效果，优化课程设计和实训方案</li>
                  <li>生成教学管理所需的统计报表</li>
                  <li>支持教学质量评估和改进决策</li>
                </ul>

                <p><strong>（四）系统维护与改进</strong></p>
                <ul>
                  <li>诊断和修复系统故障</li>
                  <li>优化系统性能和用户体验</li>
                  <li>更新和完善AI评分模型的准确性</li>
                  <li>开发新功能和优化现有功能</li>
                </ul>

                <p><strong>（五）法律合规要求</strong></p>
                <ul>
                  <li>遵守法律法规关于教育数据管理的强制性规定</li>
                  <li>配合学校或教育主管部门的数据报送要求</li>
                  <li>应对司法调查、行政执法或其他法定程序的要求</li>
                  <li>保障学校教学档案的合规性和完整性</li>
                </ul>

                <h5>四、信息的存储与安全保障措施</h5>

                <p><strong>（一）存储位置与期限</strong></p>
                <ul>
                  <li>您的所有信息均存储于平台专用服务器数据库中</li>
                  <li>服务器位于中国大陆境内，符合数据本地化要求</li>
                  <li>账号信息在教学期间持续保留；毕业后按学校规定处理</li>
                  <li>简历文件保留至当前学期结束后可申请删除</li>
                  <li>成绩数据和实训记录作为教学档案长期归档保存</li>
                  <li>操作日志保留期限不少于180天，用于安全审计</li>
                </ul>

                <p><strong>（二）安全技术措施</strong></p>
                <p>我们采取行业标准的安全技术手段保护您的信息安全：</p>
                <ul>
                  <li><strong>传输加密</strong>：全站采用HTTPS/TLS加密协议，防止传输过程中数据被窃取或篡改</li>
                  <li><strong>密码安全</strong>：使用bcrypt算法进行密码哈希加盐存储，即使数据库泄露也无法还原明文密码</li>
                  <li><strong>访问控制</strong>：基于角色的细粒度权限控制（RBAC），不同角色只能访问其职责范围内的数据</li>
                  <li><strong>数据隔离</strong>：学生数据与其他角色数据逻辑隔离，敏感字段单独保护</li>
                  <li><strong>SQL注入防护</strong>：使用参数化查询，有效防范SQL注入攻击</li>
                  <li><strong>XSS防护</strong>：前端输出编码，防止跨站脚本攻击</li>
                  <li><strong>CSRF防护</strong>：关键操作携带令牌验证，防止跨站请求伪造</li>
                  <li><strong>速率限制</strong>：API接口调用频率限制，防范暴力破解和滥用</li>
                </ul>

                <p><strong>（三）管理安全措施</strong></p>
                <ul>
                  <li>建立完善的信息安全管理制度和操作规程</li>
                  <li>定期进行安全漏洞扫描和渗透测试</li>
                  <li>制定数据备份策略，定期执行全量和增量备份</li>
                  <li>建立安全事件应急响应机制和处置预案</li>
                  <li>对管理人员进行安全意识培训和保密教育</li>
                </ul>

                <p><strong>（四）数据安全事件的响应</strong></p>
                <p>若发生或可能发生影响用户个人信息安全的重大事件（包括但不限于数据泄露、丢失、被盗用等），我们将：</p>
                <ul>
                  <li>立即启动安全应急预案</li>
                  <li>及时采取补救措施，控制风险扩散</li>
                  <li>依法履行通知义务，告知受影响的用户</li>
                  <li>配合监管部门进行调查和处理</li>
                  <li>总结经验教训，加强安全防护</li>
                </ul>

                <h5>五、信息的共享与披露</h5>
                <p>我们高度重视您的隐私权益，原则上不主动向任何第三方共享、转让或披露您的个人信息。但在以下特定情形下，我们可能会依法或在合理范围内共享或披露相关信息：</p>

                <p><strong>（一）教学管理范围内的共享</strong></p>
                <ul>
                  <li><strong>任课教师</strong>：可在其负责的班级范围内查看学生的简历、投递记录、面试成绩等信息，用于教学评分和指导</li>
                  <li><strong>面试官</strong>：可查看分配给其的学生简历和面试相关信息，用于完成面试评分任务</li>
                  <li><strong>管理员</strong>：出于系统管理和教学协调需要，可在必要范围内访问用户数据</li>
                </ul>
                <p>以上共享均遵循"最小授权原则"，相关人员只能在完成其教学职责所必须的范围内获取信息，且负有保密义务。</p>

                <p><strong>（二）法律法规要求的披露</strong></p>
                <ul>
                  <li>依据法律法规、行政命令、司法程序或政府机关的合法要求</li>
                  <li>涉及国家安全、公共安全、公共利益等重大事项时</li>
                  <li>为保护本平台或用户的合法权益需要时（如诉讼、仲裁等）</li>
                </ul>

                <p><strong>（三）用户本人主动公开</strong></p>
                <p>如果您在平台内的某些功能模块中主动公开了您的信息（如在班级排名榜中可见的成绩），则该信息将被同班同学看到。请谨慎对待此类公开行为。</p>

                <p><strong>（四）重要否定性声明</strong></p>
                <ul>
                  <li><strong>绝不出售</strong>：我们绝不会以任何形式出售您的个人信息</li>
                  <li><strong>绝不广告</strong>：我们不接入任何第三方广告联盟、追踪器或营销工具</li>
                  <li><strong>绝不推送</strong>：我们不向任何第三方发送您的信息用于商业推广</li>
                  <li><strong>绝不企业库</strong>：您的简历绝对不会进入任何企业人才数据库</li>
                  <li><strong>绝不中介</strong>：我们不会利用您的信息从事任何求职中介或招聘推荐服务</li>
                </ul>

                <h5>六、用户享有的权利</h5>
                <p>作为本平台的用户，您对自己的个人信息享有以下权利，我们将在收到请求后及时予以响应：</p>

                <p><strong>（一）知情权</strong></p>
                <p>您有权了解我们收集了哪些关于您的信息、这些信息如何被使用以及与谁共享。本隐私政策即为这一权利的实现载体。</p>

                <p><strong>（二）访问权</strong></p>
                <p>您可以在平台上查看自己的个人资料、简历信息、投递记录、成绩数据等内容。</p>

                <p><strong>（三）更正权</strong></p>
                <p>您可以更新或更正自己的联系方式、专业技能标签等个人基本信息。如需更正其他信息，请联系管理员协助处理。</p>

                <p><strong>（四）删除权</strong></p>
                <p>您可以随时删除自己上传的PDF简历文件。删除后该简历将从系统中移除，不再参与任何后续的评分或匹配流程。请注意，已产生的成绩记录和历史操作日志通常不予删除（因涉及教学档案完整性），但您可以提出特殊申请。</p>

                <p><strong>（五）撤回同意权</strong></p>
                <p>如果您不同意我们继续处理您的某些信息，可以通过注销账户的方式撤回同意。注销后，除法律法规要求保留的档案数据外，您的活跃数据将被清除或匿名化处理。</p>

                <p><strong>（六）申诉与投诉权</strong></p>
                <p>如果您认为我们对您个人信息的处理违反了法律法规或本政策的约定，您有权向我们投诉或向相关监管机构举报。</p>

                <h5>七、关于简历与模拟投递的特别说明</h5>
                <p>鉴于本平台的特殊性，我们需要特别强调以下几点：</p>

                <p><strong>（一）模拟性质声明</strong></p>
                <p>再次重申：本平台中的所有岗位均为<strong>虚构的教学场景设定</strong>，不代表任何真实用人单位的真实招聘需求。您在平台上的每一次投递、每一次面试、每一份成绩，都只是教学模拟的一部分，<strong>不产生任何真实的劳动关系、雇佣合同或就业机会</strong>。</p>

                <p><strong>（二）简历使用限制</strong></p>
                <p>您上传的简历仅在本平台内部使用，具体用途限于：</p>
                <ul>
                  <li>AI系统自动评分和质量分析</li>
                  <li>教师/面试官在线预览和评审打分</li>
                  <li>岗位匹配度的计算和分析</li>
                  <li>教学案例的脱敏引用（如有）</li>
                </ul>
                <p>您的简历<strong>不会被转发</strong>给任何外部机构、企业或个人，也<strong>不会进入任何人才数据库</strong>或招聘网站。</p>

                <p><strong>（三）成绩数据的用途限定</strong></p>
                <p>您的所有成绩数据（简历分、面试分、综合分）仅用于以下目的：</p>
                <ul>
                  <li>作为本课程的实训考核成绩</li>
                  <li>纳入您的学业评价体系</li>
                  <li>用于教学效果分析和课程改进</li>
                  <li>作为教学档案留存备查</li>
                </ul>
                <p>成绩数据<strong>不会对外公开</strong>（除非您本人同意或在班级公示范围内）、<strong>不会用于其他商业目的</strong>、<strong>不会提供给任何第三方</strong>（除非法律法规强制要求）。</p>

                <h5>八、未成年人保护</h5>
                <p>本平台主要面向在校大学生（年满18周岁）提供服务。若您未满18周岁，请在监护人知情并同意的情况下使用本平台。监护人有权了解未成年人在平台上的信息处理情况，并可联系我们获取相关信息或行使相关权利。</p>

                <h5>九、政策的修订与更新</h5>
                <p>本政策可能会根据以下因素进行修订：</p>
                <ul>
                  <li>法律法规的变化或新的监管要求出台</li>
                  <li>平台功能升级导致信息处理方式变化</li>
                  <li>用户反馈或建议促使政策完善</li>
                  <li>行业标准或最佳实践的发展</li>
                </ul>
                <p>政策修订后，我们将通过平台公告等方式通知您。对于重大变更，我们将提前通知并在必要时重新征得您的同意。继续使用平台服务即视为接受更新后的政策。</p>

                <h5>十、联系我们</h5>
                <p>如果您对本隐私政策有任何疑问、意见或建议，或者希望行使上述用户权利，请通过以下方式与我们取得联系：</p>
                <ul>
                  <li><strong>线上渠道</strong>：通过平台内的反馈功能提交问题</li>
                  <li><strong>线下渠道</strong>：直接联系平台管理员或任课教师</li>
                  <li><strong>所需信息</strong>：请提供您的用户名（学号）、问题描述及联系方式</li>
                </ul>
                <p>我们承诺在收到您的请求后<strong>7个工作日</strong>内给予回复。如遇特殊情况需延长处理时间，我们会提前告知您原因和预计完成时间。</p>

                <p class="footer-text">职面未来系统开发者 · 2026年4月4日</p>
              </div>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup>
import { reactive, getCurrentInstance, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'

const { proxy } = getCurrentInstance()
const form = reactive({ username: '', password: '', captcha: '' })
const router = useRouter()
const captchaCanvas = ref(null)
const captchaCode = ref('')

// 条款和政策弹窗
const showTermsModal = ref(false)
const showPrivacyModal = ref(false)

// 条款同意状态
const agreedAll = ref(false)

// 生成随机验证码
function generateCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

// 绘制验证码
function drawCaptcha() {
  const canvas = captchaCanvas.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  const code = generateCaptcha()
  captchaCode.value = code

  // 清空画布
  ctx.fillStyle = '#f4f7fb'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 绘制干扰线
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `hsl(${Math.random() * 360}, 50%, 70%)`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height)
    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height)
    ctx.stroke()
  }

  // 绘制验证码文字
  const fontSize = 24
  ctx.font = `bold ${fontSize}px Arial`
  ctx.textBaseline = 'middle'

  for (let i = 0; i < code.length; i++) {
    const x = 15 + i * 20
    const y = canvas.height / 2 + Math.random() * 6 - 3
    const angle = (Math.random() - 0.5) * 0.4

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = `hsl(${200 + Math.random() * 60}, 70%, 45%)`
    ctx.fillText(code[i], 0, 0)
    ctx.restore()
  }

  // 绘制干扰点
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `hsl(${Math.random() * 360}, 50%, 60%)`
    ctx.beginPath()
    ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, 1, 0, Math.PI * 2)
    ctx.fill()
  }
}

// 刷新验证码
function refreshCaptcha() {
  form.captcha = ''
  drawCaptcha()
}

// 显示自动消失的提示
function showToast(message, duration = 3000) {
  const toast = document.createElement('div')
  toast.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 14px;
    z-index: 99999;
    animation: fadeIn 0.3s ease;
  `
  toast.textContent = message
  document.body.appendChild(toast)

  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease'
    setTimeout(() => {
      document.body.removeChild(toast)
    }, 300)
  }, duration)
}

async function handleLogin() {
  // 验证验证码是否填写
  if (!form.captcha || form.captcha.trim() === '') {
    showToast('请输入验证码')
    return
  }

  // 验证验证码
  if (form.captcha.toUpperCase() !== captchaCode.value) {
    showToast('验证码错误，请重新输入')
    refreshCaptcha()
    return
  }

  try {
    const res = await request.post('/api/auth/login', {
      username: form.username,
      password: form.password
    })
    localStorage.setItem('token', res.token)
    localStorage.setItem('role', res.role)
    localStorage.setItem('real_name', res.real_name || '')
    localStorage.setItem('username', res.username || '')

    // 检查是否需要强制修改密码（学生首次登录）
    if (res.require_password_change) {
      router.push('/change-password')
      return
    }

    router.push('/')
  } catch (error) {
    await proxy.$alert(error.response?.data?.message || '登录失败')
    refreshCaptcha()
  }
}

onMounted(() => {
  drawCaptcha()
})
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: url('/bjt.jpg') center/cover no-repeat;
  position: relative;
  overflow: hidden;
}

/* 背景扫光效果 */
.login-page::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    105deg,
    transparent 40%,
    rgba(255, 255, 255, 0.15) 50%,
    transparent 60%
  );
  animation: bg-shine 6s ease-in-out infinite;
  pointer-events: none;
}

@keyframes bg-shine {
  0% {
    transform: translateX(-100%) skewX(-15deg);
  }
  100% {
    transform: translateX(200%) skewX(-15deg);
  }
}

.login-card {
  width: 100%;
  max-width: 380px;
  background: linear-gradient(0deg, rgb(255, 255, 255) 0%, rgb(244, 247, 251) 100%);
  border-radius: 40px;
  padding: 35px 40px;
  border: 5px solid rgb(255, 255, 255);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 30px 30px -20px;
}

/* Logo容器 */
.logo-container {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.logo-shine-wrapper {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(16, 137, 211, 0.2);
}

.login-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #fff;
  padding: 10px;
  border-radius: 50%;
}

/* 扫光效果 */
.shine-effect {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.4) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: shine 3s infinite;
  pointer-events: none;
}

@keyframes shine {
  0% {
    left: -100%;
  }
  50%, 100% {
    left: 100%;
  }
}

.form {
  margin-top: 10px;
}

.input-field {
  width: 100%;
  background: white;
  border: none;
  padding: 15px 20px;
  border-radius: 20px;
  margin-top: 15px;
  box-shadow: #cff0ff 0px 10px 10px -5px;
  border-inline: 2px solid transparent;
  font-size: 15px;
}

.input-field::placeholder {
  color: rgb(170, 170, 170);
}

.input-field:focus {
  outline: none;
  border-inline: 2px solid #12B1D1;
}

.login-button {
  display: block;
  width: 100%;
  font-weight: bold;
  background: linear-gradient(45deg, rgb(16, 137, 211) 0%, rgb(18, 177, 209) 100%);
  color: white;
  padding: 15px;
  margin-top: 25px;
  border-radius: 20px;
  box-shadow: rgba(133, 189, 215, 0.88) 0px 20px 10px -15px;
  border: none;
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
  cursor: pointer;
  font-size: 16px;
}

.login-button:hover {
  transform: scale(1.03);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 23px 10px -20px;
}

.login-button:active {
  transform: scale(0.95);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 15px 10px -10px;
}

.login-button:disabled,
.login-button.disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
  box-shadow: rgba(133, 189, 215, 0.5) 0px 20px 10px -15px;
}

.login-button:disabled:hover,
.login-button.disabled:hover {
  transform: none;
  box-shadow: rgba(133, 189, 215, 0.5) 0px 20px 10px -15px;
}

/* 验证码样式 */
.captcha-row {
  display: flex;
  gap: 10px;
  margin-top: 15px;
  align-items: center;
}

.captcha-input {
  flex: 1;
  margin-top: 0 !important;
  text-transform: uppercase;
  letter-spacing: 4px;
  font-weight: 600;
}

.captcha-box {
  width: 100px;
  height: 46px;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
  background: #f4f7fb;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);
}

.captcha-box:hover {
  border-color: #1089d3;
  box-shadow: 0 0 12px rgba(16, 137, 211, 0.2);
}

.captcha-box canvas {
  width: 100%;
  height: 100%;
  display: block;
}

/* 条款同意区域 */
.agreement-section {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 自定义复选框 - 参考 Uiverse.io */
.checkbox-wrapper {
  display: flex;
  align-items: center;
  cursor: pointer;
  position: relative;
  padding-left: 32px;
  user-select: none;
}

.checkbox-input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.checkbox-custom {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  height: 20px;
  width: 20px;
  background-color: #fff;
  border: 2px solid #ddd;
  border-radius: 6px;
  transition: all 0.25s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.checkbox-wrapper:hover .checkbox-custom {
  border-color: #1089d3;
  box-shadow: 0 2px 8px rgba(16, 137, 211, 0.2);
}

.checkbox-input:checked ~ .checkbox-custom {
  background: linear-gradient(45deg, rgb(16, 137, 211) 0%, rgb(18, 177, 209) 100%);
  border-color: rgb(16, 137, 211);
  box-shadow: 0 4px 12px rgba(16, 137, 211, 0.3);
}

.checkbox-custom::after {
  content: '';
  position: absolute;
  display: none;
  left: 5px;
  top: 2px;
  width: 5px;
  height: 9px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
  animation: checkmark 0.3s ease forwards;
}

.checkbox-input:checked ~ .checkbox-custom::after {
  display: block;
}

@keyframes checkmark {
  0% {
    transform: rotate(45deg) scale(0);
    opacity: 0;
  }
  50% {
    transform: rotate(45deg) scale(1.2);
    opacity: 1;
  }
  100% {
    transform: rotate(45deg) scale(1);
    opacity: 1;
  }
}

.checkbox-label {
  font-size: 13px;
  color: #666;
  line-height: 1.4;
  white-space: nowrap;
}

.link-text {
  color: rgb(16, 137, 211);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  text-decoration: none;
}

.link-text:hover {
  color: rgb(18, 177, 209);
  text-decoration: underline;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 100%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f5f5f5;
  color: #666;
}

.modal-body {
  padding: 0;
  overflow: hidden;
}

.terms-text {
  padding: 20px;
  max-height: calc(80vh - 60px);
  overflow-y: auto;
  line-height: 1.6;
  color: #444;
}

.terms-text h4 {
  margin: 0 0 8px 0;
  font-size: 16px;
  color: #333;
}

.terms-text .version {
  font-size: 12px;
  color: #999;
  margin-bottom: 16px;
}

.terms-text h5 {
  margin: 16px 0 8px 0;
  font-size: 14px;
  color: #1089d3;
}

.terms-text p {
  margin: 8px 0;
  font-size: 13px;
}

.terms-text ul {
  margin: 8px 0;
  padding-left: 20px;
}

.terms-text li {
  margin: 4px 0;
  font-size: 13px;
}

.terms-text .footer-text {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #eee;
  font-size: 12px;
  color: #999;
  text-align: center;
}

/* Toast 提示动画 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes fadeOut {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .modal-content {
    max-width: 100%;
    max-height: 85vh;
    border-radius: 12px;
  }

  .terms-text {
    padding: 16px;
    max-height: calc(85vh - 60px);
  }

  .terms-text h4 {
    font-size: 15px;
  }

  .terms-text h5 {
    font-size: 13px;
  }

  .terms-text p,
  .terms-text li {
    font-size: 12px;
  }

  .agreement-section {
    gap: 10px;
  }

  .checkbox-label {
    font-size: 11px;
    white-space: nowrap;
  }

  .checkbox-wrapper {
    padding-left: 28px;
  }

  .checkbox-custom {
    height: 18px;
    width: 18px;
  }

  .checkbox-custom::after {
    left: 4px;
    top: 1px;
    width: 4px;
    height: 8px;
  }

  .captcha-row {
    gap: 8px;
  }

  .captcha-box {
    width: 90px;
    height: 42px;
  }

  .captcha-input {
    font-size: 14px;
    letter-spacing: 3px;
  }
}
</style>
